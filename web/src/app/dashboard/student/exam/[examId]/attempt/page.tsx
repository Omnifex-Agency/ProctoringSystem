'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter, useParams } from 'next/navigation';
import Script from 'next/script';
import { LayoutGrid, Timer, Send, Home, ChevronLeft, ChevronRight, AlertTriangle, Loader2 } from 'lucide-react';
import { auth, db } from '@/lib/firebase';
import { onAuthStateChanged } from 'firebase/auth';
import { doc, getDoc, addDoc, collection } from 'firebase/firestore';

// Types for external libs
declare global {
    interface Window {
        faceapi: any;
        vad: any;
        ort: any;
    }
}

interface Question {
    questionText: string;
    options: string[];
    correct: number;
    marks?: number;
}

interface ExamData {
    testName: string;
    duration: number;
    questions: Question[];
}

export default function AttemptExamPage() {
    const params = useParams();
    const examId = params?.examId as string;
    const router = useRouter();

    // State
    const [loading, setLoading] = useState(true);
    const [examData, setExamData] = useState<ExamData | null>(null);
    const [currentQIndex, setCurrentQIndex] = useState(0);
    const [answers, setAnswers] = useState<{ [key: number]: string }>({});
    const [timeLeft, setTimeLeft] = useState(0);
    const [violationMsg, setViolationMsg] = useState<string | null>(null);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [isFullscreen, setIsFullscreen] = useState(true); // Assume starts true or enforced

    const [violationCount, setViolationCount] = useState(0);
    const [violations, setViolations] = useState<any[]>([]);
    const lastViolationTime = useRef<{ [key: string]: number }>({});
    const webcamInterval = useRef<NodeJS.Timeout | null>(null);
    const consecutiveNoFace = useRef(0);
    const REQUIRED_NO_FACE_FRAMES = 3; // Require 3 consecutive failures before violation

    // Refs for Media
    const videoRef = useRef<HTMLVideoElement>(null);
    const violationTimeoutRef = useRef<NodeJS.Timeout | null>(null);
    const audioContext = useRef<AudioContext | null>(null);
    const vadInstance = useRef<any>(null);

    // --- Initialization ---

    useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, async (user) => {
            if (!user) {
                router.push('/login');
                return;
            }

            if (examId) {
                const snap = await getDoc(doc(db, 'exams', examId));
                if (snap.exists()) {
                    const data = snap.data() as ExamData;
                    setExamData(data);
                    setTimeLeft((data.duration || 60) * 60);
                    setLoading(false);

                    // Request Fullscreen on load
                    enterFullscreen();
                } else {
                    alert("Exam not found");
                    router.push('/dashboard/student');
                }
            }
        });
        return () => {
            unsubscribe();
            if (webcamInterval.current) clearInterval(webcamInterval.current);
            if (vadInstance.current) vadInstance.current.destroy();
        };
    }, [examId, router]);

    // --- Timer ---

    useEffect(() => {
        if (loading || timeLeft <= 0) return;
        const timer = setInterval(() => {
            setTimeLeft(prev => {
                if (prev <= 1) {
                    clearInterval(timer);
                    submitExam();
                    return 0;
                }
                return prev - 1;
            });
        }, 1000);
        return () => clearInterval(timer);
    }, [loading, timeLeft]);

    // --- Proctoring Logic (Lazy Load) ---

    const handleFaceApiLoad = async () => {
        try {
            await window.faceapi.nets.tinyFaceDetector.loadFromUri('/models');
            await window.faceapi.nets.faceLandmark68TinyNet.loadFromUri('/models');
            startWebcam();
        } catch (e) {
            console.error("FaceAPI Load Error", e);
        }
    };

    const handleVadLoad = async () => {
        try {
            // Suppress benign ONNX Runtime warnings (like "Unknown CPU vendor")
            if (window.ort) {
                window.ort.env.logLevel = 'error';
            }

            const myvad = await window.vad.MicVAD.new({
                onSpeechStart: () => {
                    triggerViolation("Voice Activity Detected", "VOICE_ACTIVITY");
                },
                onSpeechEnd: () => {
                    // Optional: log when speech ends
                }
            });
            vadInstance.current = myvad;
            myvad.start();
        } catch (e) {
            console.error("VAD initialization error", e);
        }
    };

    const startWebcam = async () => {
        if (navigator.mediaDevices.getUserMedia && videoRef.current) {
            try {
                const stream = await navigator.mediaDevices.getUserMedia({ video: true });
                videoRef.current.srcObject = stream;
                // Start Loop
                if (webcamInterval.current) clearInterval(webcamInterval.current);
                webcamInterval.current = setInterval(analyzeFrame, 2000);
            } catch (err) {
                console.error("Webcam access denied", err);
                alert("Webcam access is required for proctoring.");
            }
        }
    };

    const analyzeFrame = async () => {
        if (!videoRef.current || !window.faceapi) return;

        // Ensure video is playing and has dimensions
        if (videoRef.current.paused || videoRef.current.ended || !videoRef.current.videoWidth) return;

        // Set proper threshold for face detection
        const options = new window.faceapi.TinyFaceDetectorOptions({
            inputSize: 416,
            scoreThreshold: 0.5 // Confidence threshold to reduce false positives
        });

        const detections = await window.faceapi
            .detectAllFaces(videoRef.current, options)
            .withFaceLandmarks(true);

        if (detections.length === 0) {
            consecutiveNoFace.current++;
            if (consecutiveNoFace.current >= REQUIRED_NO_FACE_FRAMES) {
                triggerViolation("No Face Detected", "NO_FACE_PROLONGED");
            }
        } else if (detections.length > 1) {
            consecutiveNoFace.current = 0;
            triggerViolation("Multiple People Detected", "MULTIPLE_FACES");
        } else {
            consecutiveNoFace.current = 0;

            // Analyze single face for violations
            const detection = detections[0];
            const box = detection.detection.box;

            // Check face size (too far or too close)
            const faceArea = box.width * box.height;
            const videoArea = videoRef.current.videoWidth * videoRef.current.videoHeight;
            const faceRatio = faceArea / videoArea;

            if (faceRatio < 0.02) {
                triggerViolation("Face Too Far From Camera", "FACE_TOO_FAR");
            }

            if (faceRatio > 0.6) {
                triggerViolation("Face Too Close To Camera", "FACE_TOO_CLOSE");
            }

            // Check if face is centered (looking away detection)
            const centerX = box.x + box.width / 2;
            const videoCenterX = videoRef.current.videoWidth / 2;
            const offsetRatio = Math.abs(centerX - videoCenterX) / videoRef.current.videoWidth;

            if (offsetRatio > 0.3) {
                triggerViolation("Looking Away From Screen", "FACE_OFF_CENTER");
            }
        }
    };

    const triggerViolation = async (msg: string, type: string) => {
        setViolationMsg(msg);
        if (violationTimeoutRef.current) clearTimeout(violationTimeoutRef.current);
        violationTimeoutRef.current = setTimeout(() => setViolationMsg(null), 3000);

        const now = Date.now();
        const lastTime = lastViolationTime.current[type] || 0;

        // Throttle to 1 violation log every 5 seconds per type to avoid spam
        if (now - lastTime > 5000) {
            lastViolationTime.current[type] = now;
            const user = auth.currentUser;

            if (user && examId) {
                const violationData = {
                    studentId: user.uid,
                    studentName: user.displayName || "Unknown",
                    studentEmail: user.email,
                    type,
                    message: msg,
                    timestamp: new Date().toISOString(),
                    examId
                };

                // Update local state for submission
                setViolations(prev => [...prev, violationData]);
                setViolationCount(prev => prev + 1);

                // Log to DB
                try {
                    await addDoc(collection(db, `exams/${examId}/violations`), violationData);
                } catch (e) {
                    console.error("Failed to save violation", e);
                }
            }
        }
    };

    // --- Fullscreen Enforcement ---

    const enterFullscreen = async () => {
        try {
            await document.documentElement.requestFullscreen();
        } catch (e) { console.warn("Fullscreen request denied/failed", e); }
    };

    useEffect(() => {
        const handleFSChange = () => {
            if (!document.fullscreenElement) {
                setIsFullscreen(false);
                triggerViolation("Exited Fullscreen", "EXIT_FS");
            } else {
                setIsFullscreen(true);
            }
        };

        document.addEventListener('fullscreenchange', handleFSChange);
        return () => document.removeEventListener('fullscreenchange', handleFSChange);
    }, []);


    // --- Helper Functions ---

    const formatTime = (seconds: number) => {
        const m = Math.floor(seconds / 60);
        const s = seconds % 60;
        return `${m}:${s.toString().padStart(2, '0')}`;
    };

    const submitExam = async () => {
        if (isSubmitting) return;
        setIsSubmitting(true);

        const user = auth.currentUser;
        if (!user || !examData) return;

        let score = 0;
        const responses: any[] = [];

        examData.questions.forEach((q, i) => {
            const selected = answers[i] || null;
            let isCorrect = false;

            // Handle both array format [1] and number format 1
            // correct field uses 1-based indexing (1 = first option, 2 = second option, etc.)
            let correctValue = q.correct;
            if (Array.isArray(correctValue)) {
                correctValue = correctValue[0]; // Extract from array
            }

            // Convert to number and adjust from 1-based to 0-based index
            const correctIndex = Number(correctValue) - 1;
            const correctAnswer = q.options[correctIndex];

            if (selected === correctAnswer) {
                score += q.marks || 1;
                isCorrect = true;
            }

            responses.push({ question: q.questionText, selected, isCorrect, correctAnswer: correctAnswer });
        });

        try {
            await addDoc(collection(db, `exams/${examId}/submissions`), {
                studentName: user.displayName || "Unknown",
                studentEmail: user.email,
                studentId: user.uid,
                examId,
                examTitle: examData.testName,
                submittedAt: new Date().toISOString(),
                totalScore: score,
                responses,
                violationCount: violations.length, // Ensure we catch any recent ones
                violations: violations // Include the tracking log
            });

            // Exit FS before navigating
            if (document.exitFullscreen) await document.exitFullscreen().catch(() => { });
            router.push('/dashboard/student/results');
        } catch (error) {
            console.error("Submission error", error);
            alert("Failed to submit. Check connection.");
            setIsSubmitting(false);
        }
    };

    if (loading) return <div className="h-screen flex items-center justify-center"><Loader2 className="animate-spin w-10 h-10 text-blue-600" /></div>;

    return (
        <div className="h-screen flex flex-col bg-gray-50 overflow-hidden select-none" onContextMenu={e => e.preventDefault()}>
            {/* Scripts */}
            <Script
                src="https://cdn.jsdelivr.net/npm/@vladmandic/face-api/dist/face-api.min.js"
                onLoad={handleFaceApiLoad}
            />
            <Script
                src="https://cdn.jsdelivr.net/npm/onnxruntime-web/dist/ort.min.js"
            />
            <Script
                src="https://cdn.jsdelivr.net/npm/@ricky0123/vad-web@latest/dist/bundle.min.js"
                onLoad={handleVadLoad}
            />

            {/* Fullscreen Warning Overlay */}
            {!isFullscreen && (
                <div className="fixed inset-0 z-50 bg-red-900/95 flex flex-col items-center justify-center text-white text-center p-4">
                    <AlertTriangle className="w-24 h-24 mb-6 text-red-400" />
                    <h2 className="text-4xl font-bold mb-4">Exam Paused!</h2>
                    <p className="text-xl max-w-md mb-8">You have attempted to exit full-screen mode.</p>
                    <button onClick={enterFullscreen} className="px-8 py-3 bg-white text-red-900 font-bold rounded-lg hover:bg-red-50">Return to Exam</button>
                </div>
            )}

            {/* Header */}
            <header className="bg-white border-b border-gray-200 h-16 flex items-center justify-between px-6 shadow-sm z-40 relative flex-shrink-0">
                <div className="flex items-center gap-4">
                    <div className="bg-gray-900 text-white p-2 rounded-lg"><LayoutGrid className="w-5 h-5" /></div>
                    <div>
                        <h2 className="font-bold text-gray-900 text-lg leading-tight truncate max-w-[200px]">{examData?.testName}</h2>
                        <span className="text-xs text-green-600 flex items-center gap-1 font-medium"><span className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></span> Live Proctoring Active</span>
                    </div>
                </div>

                <div className="absolute left-1/2 top-1/2 transform -translate-x-1/2 -translate-y-1/2">
                    <div className={`px-5 py-2 rounded-full font-mono text-xl font-bold shadow-md flex items-center gap-2 min-w-[140px] justify-center text-white ${timeLeft < 300 ? 'bg-red-600 animate-pulse' : 'bg-gray-900'}`}>
                        <Timer className="w-4 h-4 text-blue-400" />
                        {formatTime(timeLeft)}
                    </div>
                </div>

                <button onClick={submitExam} disabled={isSubmitting} className="px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-lg shadow-sm transition-colors text-sm flex items-center gap-2">
                    {isSubmitting ? 'Submitting...' : 'Submit Exam'} <Send className="w-4 h-4" />
                </button>
            </header>

            {/* Main Content */}
            <div className="flex flex-1 overflow-hidden">
                {/* Sidebar Palette */}
                <aside className="w-72 bg-white border-r border-gray-200 flex flex-col z-30 shadow-sm hidden md:flex">
                    <div className="p-5 border-b border-gray-100">
                        <h3 className="font-bold text-gray-700 mb-2">Question Palette</h3>
                        <div className="flex gap-2 text-xs text-gray-500">
                            <div className="flex items-center gap-1"><span className="w-3 h-3 bg-green-500 rounded-sm"></span> Answered</div>
                            <div className="flex items-center gap-1"><span className="w-3 h-3 bg-gray-200 rounded-sm"></span> Pending</div>
                        </div>
                    </div>
                    <div className="flex-1 overflow-y-auto p-5">
                        <div className="grid grid-cols-4 gap-3">
                            {examData?.questions.map((_, i) => (
                                <button
                                    key={i}
                                    onClick={() => setCurrentQIndex(i)}
                                    className={`w-10 h-10 rounded-lg text-sm font-bold flex items-center justify-center border transition-all ${answers[i] ? 'bg-green-500 text-white border-green-600' : 'bg-white text-gray-500 border-gray-200 hover:bg-gray-50'
                                        } ${currentQIndex === i ? 'ring-2 ring-offset-2 ring-gray-900 transform scale-105' : ''}`}
                                >
                                    {i + 1}
                                </button>
                            ))}
                        </div>
                    </div>
                </aside>

                {/* Question Area */}
                <main className="flex-1 overflow-y-auto bg-gray-50 p-8 md:p-12 relative">
                    <div className="max-w-3xl mx-auto pb-24">
                        <div className="bg-white p-8 rounded-2xl shadow-sm border border-gray-200 min-h-[400px]">
                            <div className="mb-6">
                                <span className="inline-block px-3 py-1 bg-gray-100 text-gray-600 rounded-full text-sm font-bold mb-4">Question {currentQIndex + 1} of {examData?.questions.length}</span>
                                <h2 className="text-xl md:text-2xl font-medium text-gray-900 leading-normal">{examData?.questions[currentQIndex].questionText}</h2>
                            </div>
                            <div className="space-y-3">
                                {examData?.questions[currentQIndex].options.map((opt, i) => (
                                    <label key={i} className={`flex items-center p-4 border-2 rounded-xl cursor-pointer transition-all group ${answers[currentQIndex] === opt ? 'border-blue-600 bg-blue-50' : 'border-gray-200 hover:border-blue-300'}`}>
                                        <input
                                            type="radio"
                                            name={`q_${currentQIndex}`}
                                            className="w-5 h-5 text-blue-600 border-gray-300 focus:ring-blue-500"
                                            checked={answers[currentQIndex] === opt}
                                            onChange={() => setAnswers(prev => ({ ...prev, [currentQIndex]: opt }))}
                                        />
                                        <span className="ml-4 text-base md:text-lg text-gray-700 font-medium group-hover:text-gray-900">{opt}</span>
                                    </label>
                                ))}
                            </div>
                        </div>

                        <div className="flex justify-between mt-8">
                            <button
                                disabled={currentQIndex === 0}
                                onClick={() => setCurrentQIndex(prev => prev - 1)}
                                className="px-6 py-3 bg-white border border-gray-300 text-gray-700 font-medium rounded-lg hover:bg-gray-50 disabled:opacity-50 flex items-center"
                            >
                                <ChevronLeft className="w-4 h-4 mr-2" /> Previous
                            </button>
                            <button
                                disabled={!examData || currentQIndex === examData.questions.length - 1}
                                onClick={() => setCurrentQIndex(prev => prev + 1)}
                                className="px-6 py-3 bg-gray-900 text-white font-medium rounded-lg hover:bg-black disabled:opacity-50 flex items-center"
                            >
                                Next <ChevronRight className="w-4 h-4 ml-2" />
                            </button>
                        </div>
                    </div>
                </main>
            </div>

            {/* Webcam Overlay */}
            <div className="fixed top-20 right-6 w-48 h-36 rounded-xl overflow-hidden shadow-lg border-2 border-blue-500 bg-black z-50 group hover:scale-105 transition-transform">
                <video ref={videoRef} autoPlay muted playsInline className="w-full h-full object-cover transform scale-x-[-1]"></video>
                <div className="absolute top-2 right-2 flex gap-1">
                    <div className="w-2 h-2 bg-red-500 rounded-full animate-ping"></div>
                    <div className="w-2 h-2 bg-red-500 rounded-full absolute"></div>
                </div>
                <div className="absolute bottom-0 inset-x-0 bg-black/60 text-white text-[10px] text-center p-1 opacity-0 group-hover:opacity-100 transition-opacity">Monitoring Active</div>
            </div>

            {/* Toast */}
            {violationMsg && (
                <div className="fixed top-60 right-6 w-56 bg-red-50 border-l-4 border-red-500 text-red-700 p-3 rounded shadow-lg flex items-start gap-3 z-40 animate-fade-in-right">
                    <AlertTriangle className="w-5 h-5 flex-shrink-0" />
                    <div>
                        <p className="font-bold text-sm">Violation Detected</p>
                        <p className="text-xs">{violationMsg}</p>
                    </div>
                </div>
            )}
        </div>
    );
}
