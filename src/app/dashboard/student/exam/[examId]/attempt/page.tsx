'use client';

import { useState, useEffect, useRef, useMemo } from 'react';
import { useRouter, useParams } from 'next/navigation';
import Script from 'next/script';
import { LayoutGrid, Timer, Send, Home, ChevronLeft, ChevronRight, AlertTriangle, Loader2, ScanFace, Activity, Mic, Video, VideoOff } from 'lucide-react';
import { auth, db } from '@/lib/firebase';
import { onAuthStateChanged } from 'firebase/auth';
import { doc, getDoc, addDoc, collection } from 'firebase/firestore';
import { estimateHeadPose, smoothPose, HeadPose, isDeviation } from '@/lib/proctoring/pose-utils';
import { RiskEngine, RiskState } from '@/lib/proctoring/risk-engine';

// Types for external libs
declare global {
    interface Window {
        faceapi: any;
    }
}

interface Question {
    questionText: string;
    options: string[];
    correct: number | number[];
    marks?: number;
    type?: string;
}

interface ExamData {
    testName: string;
    duration: number;
    questions: Question[];
}

// Calibration Data Structure
interface CalibrationProfile {
    baselineYaw: number;
    baselinePitch: number;
    baselineRoll: number;
    minFaceSize: number;
    lightingLevel: number; // 0-255
}

export default function AttemptExamPage() {
    const params = useParams();
    const examId = params?.examId as string;
    const router = useRouter();

    // --- State: Exam Logic ---
    const [loading, setLoading] = useState(true);
    const [examData, setExamData] = useState<ExamData | null>(null);
    const [currentQIndex, setCurrentQIndex] = useState(0);
    const [answers, setAnswers] = useState<{ [key: number]: string | string[] }>({});
    const [timeLeft, setTimeLeft] = useState(0);
    const [isSubmitting, setIsSubmitting] = useState(false);

    // --- State: AI & Security ---
    // --- State: AI & Security ---
    const [isCalibrating, setIsCalibratingState] = useState(true);
    const isCalibratingRef = useRef(true); // Ref for loop access
    const [calibrationProgress, setCalibrationProgressState] = useState(0);
    const calibrationProgressRef = useRef(0); // Ref for loop access

    const setIsCalibrating = (val: boolean) => {
        setIsCalibratingState(val);
        isCalibratingRef.current = val;
    };
    const setCalibrationProgress = (val: number | ((prev: number) => number)) => {
        setCalibrationProgressState(prev => {
            const newVal = typeof val === 'function' ? val(prev) : val;
            calibrationProgressRef.current = newVal;
            return newVal;
        });
    };

    const [calibrationProfile, setCalibrationProfileState] = useState<CalibrationProfile | null>(null);
    const calibrationProfileRef = useRef<CalibrationProfile | null>(null);
    const setCalibrationProfile = (p: CalibrationProfile) => {
        setCalibrationProfileState(p);
        calibrationProfileRef.current = p;
    };

    const [riskState, setRiskState] = useState<RiskState>({ score: 0, band: 'GREEN', activeViolations: [] });
    const [isFullscreen, setIsFullscreen] = useState(false);
    const [faceApiLoaded, setFaceApiLoaded] = useState(false);
    const [debugPose, setDebugPose] = useState<HeadPose>({ yaw: 0, pitch: 0, roll: 0 });
    const [cocoModel, setCocoModelState] = useState<any>(null);
    const cocoModelRef = useRef<any>(null);
    const setCocoModel = (model: any) => {
        setCocoModelState(model);
        cocoModelRef.current = model;
    };
    const frameCount = useRef(0);

    // --- Refs ---
    const videoRef = useRef<HTMLVideoElement>(null);
    const streamRef = useRef<MediaStream | null>(null);
    const audioRef = useRef<AudioContext | null>(null);
    const analyserRef = useRef<AnalyserNode | null>(null);

    const riskEngine = useMemo(() => new RiskEngine(), []);
    const poseHistory = useRef<HeadPose[]>([]);
    const violationHistory = useRef<{ [key: string]: number }>({}); // Timestamp of last violation type

    // --- 1. Initialization & Auth ---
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
                } else {
                    alert("Exam not found");
                    router.push('/dashboard/student');
                }
            }
        });
        return () => {
            unsubscribe();
            stopWebcam();
        };
    }, [examId, router]);

    // --- 2. Timer Loop ---
    useEffect(() => {
        if (loading || isCalibrating || timeLeft <= 0) return;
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
    }, [loading, isCalibrating, timeLeft]);

    // --- 3. Fullscreen & Tab Security ---
    useEffect(() => {
        const handleFSChange = () => {
            setIsFullscreen(!!document.fullscreenElement);
            if (!document.fullscreenElement && !isCalibrating) {
                // If they exit fullscreen during exam, it's a violation
                // We add it to the check loop via a flag or instant trigger
            }
        };
        document.addEventListener('fullscreenchange', handleFSChange);

        // Tab Switching
        const handleVisibility = () => {
            if (document.hidden && !isCalibrating) {
                // We will log this via the Risk Engine in the next frame cycle
            }
        };
        document.addEventListener('visibilitychange', handleVisibility);

        return () => {
            document.removeEventListener('fullscreenchange', handleFSChange);
            document.removeEventListener('visibilitychange', handleVisibility);
        };
    }, [isCalibrating]);

    const enterFullscreen = async () => {
        try {
            await document.documentElement.requestFullscreen();
        } catch (e) {
            console.error("Fullscreen denied", e);
            alert("Please allow fullscreen to proceed.");
        }
    };

    // --- 4. Webcam & FaceAPI Integration ---

    const handleFaceApiLoad = async () => {
        try {
            // Load lighter models
            await window.faceapi.nets.tinyFaceDetector.loadFromUri('/models');
            await window.faceapi.nets.faceLandmark68TinyNet.loadFromUri('/models');

            // Load Object Detection (COCO-SSD)
            try {
                const tf = await import('@tensorflow/tfjs');
                const cocoSsd = await import('@tensorflow-models/coco-ssd');

                // Explicitly wait for backend. 
                // Using 'cpu' is safest for stability if WebGL fails, but 'webgl' is faster.
                // We'll trust the default auto-resolution but log the backend.
                await tf.ready();
                console.log("TFJS Backend:", tf.getBackend());

                // Load model with explicit defaults to prevent hanging on config
                const model = await cocoSsd.load({ base: 'lite_mobilenet_v2' });
                setCocoModel(model);
                console.log("COCO-SSD Loaded Successfully");
            } catch (err) {
                console.warn("Object Detection failed to load", err);
            }

            setFaceApiLoaded(true);
            startWebcam();
        } catch (e) {
            console.error("FaceAPI Error", e);
        }
    };

    const startWebcam = async () => {
        if (navigator.mediaDevices.getUserMedia && videoRef.current) {
            try {
                const stream = await navigator.mediaDevices.getUserMedia({ video: { width: 640, height: 480 }, audio: true });
                streamRef.current = stream;
                videoRef.current.srcObject = stream;

                // Audio Setup for Speech Detection
                const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
                audioRef.current = audioCtx;
                const analyser = audioCtx.createAnalyser();
                analyser.fftSize = 256;
                const source = audioCtx.createMediaStreamSource(stream);
                source.connect(analyser);
                analyserRef.current = analyser;

                // Start Analysis Loop
                requestAnimationFrame(analysisLoop);
            } catch (err) {
                console.error("Webcam denied", err);
                alert("Camera access is required for proctoring.");
            }
        }
    };

    const stopWebcam = () => {
        streamRef.current?.getTracks().forEach(t => t.stop());
        audioRef.current?.close();
    };

    // --- 5. Core AI Pipeline ---

    const analysisLoop = async () => {
        if (!videoRef.current || videoRef.current.paused || videoRef.current.ended || !window.faceapi) {
            requestAnimationFrame(analysisLoop);
            return;
        }

        // A. Object Detection (Phone) - Throttled: Every 30 frames (~1 sec)
        frameCount.current++;
        const currentViolations: string[] = [];

        if (cocoModelRef.current && (frameCount.current % 30 === 0)) {
            try {
                const predictions = await cocoModelRef.current.detect(videoRef.current);
                const hasPhone = predictions.some((p: any) => p.class === 'cell phone' && p.score > 0.5);
                if (hasPhone) {
                    currentViolations.push('PHONE_DETECTED');
                }
            } catch (err) { console.error("Object detection error", err); }
        }

        // B. Face Detection
        // Using inputSize 320 for speed during loop, 512 during calibration if needed.
        const options = new window.faceapi.TinyFaceDetectorOptions({ inputSize: 320, scoreThreshold: 0.5 });
        const detections = await window.faceapi.detectAllFaces(videoRef.current, options).withFaceLandmarks(true);

        // const currentViolations: string[] = []; // Removed previous declaration

        // B. Analyze Frame
        if (detections.length === 0) {
            currentViolations.push('FACE_MISSING');
        } else if (detections.length > 1) {
            currentViolations.push('MULTIPLE_FACES');
        } else {
            // Single face - analyze Pose
            const detection = detections[0];
            const landmarks = detection.landmarks;
            const pose = estimateHeadPose(landmarks);

            // Push to history for smoothing
            poseHistory.current.push(pose);
            if (poseHistory.current.length > 10) poseHistory.current.shift();

            const smoothed = smoothPose(poseHistory.current);
            setDebugPose(smoothed);

            // C. Calibration Logic
            if (isCalibratingRef.current) {
                // If calibrating, we just accumulate data
                // For simplicity in this demo, we take the capture after progress reaches 100
                setCalibrationProgress(prev => Math.min(100, prev + 1));

                // Check Ref, not state (which is stale)
                if (calibrationProgressRef.current >= 100 && !calibrationProfileRef.current) {
                    setCalibrationProfile({
                        baselineYaw: smoothed.yaw,
                        baselinePitch: smoothed.pitch,
                        baselineRoll: smoothed.roll,
                        minFaceSize: detection.detection.box.width,
                        lightingLevel: 128 // Mock for now
                    });
                    // End Calibration
                    setTimeout(() => setIsCalibrating(false), 500);
                }
                requestAnimationFrame(analysisLoop);
                return;
            }

            // D. Proctoring Checks (Only if Calibrated)
            if (calibrationProfileRef.current) {
                const profile = calibrationProfileRef.current;
                // 1. Head Pose (Yaw)
                // Threshold: > 25 degrees difference
                if (Math.abs(smoothed.yaw - profile.baselineYaw) > 25) {
                    currentViolations.push('LOOKING_AWAY');
                }

                // 2. Head Pitch (Looking Down)
                // Threshold: > 20 degrees down
                if ((smoothed.pitch - profile.baselinePitch) > 20) {
                    currentViolations.push('LOOKING_DOWN');
                }
            }
        }

        // E. Audio Analysis
        if (audioRef.current && analyserRef.current) {
            const dataArray = new Uint8Array(analyserRef.current.frequencyBinCount);
            analyserRef.current.getByteFrequencyData(dataArray);

            // Simple Voice Energy (300Hz - 3400Hz range approx maps to bin indices)
            let voiceEnergy = 0;
            for (let i = 2; i < 18; i++) { voiceEnergy += dataArray[i] || 0; }
            const avgEnergy = voiceEnergy / 16;

            if (avgEnergy > 50) {
                currentViolations.push('SPEAKING');

                // Semantic Audio Trigger
                // If speaking persists (via risk engine persistence or simple throttle)
                const now = Date.now();
                if (!isTranscribing.current && (now - lastTranscribeTime.current > 15000)) {
                    captureAndTranscribe();
                }
            }
        }

        // F. Browser State Checks
        if (!document.fullscreenElement) currentViolations.push('TAB_SWITCH');
        if (document.hidden) currentViolations.push('TAB_SWITCH');

        // G. Update Risk Engine
        const newState = riskEngine.update(currentViolations);
        setRiskState(newState);

        // H. Log to Server if High Risk (Throttled)
        if (newState.activeViolations.length > 0) {
            const now = Date.now();
            const type = newState.activeViolations[0];
            // Simple throttle: Log only once every 5 seconds per type
            if (!violationHistory.current[type] || (now - violationHistory.current[type] > 5000)) {
                violationHistory.current[type] = now;
                logViolationToServer(type, newState);
            }
        }

        requestAnimationFrame(analysisLoop);
    };

    const isTranscribing = useRef(false);
    const lastTranscribeTime = useRef(0);

    const captureAndTranscribe = async () => {
        if (!streamRef.current) return;
        isTranscribing.current = true;
        lastTranscribeTime.current = Date.now();

        try {
            // Dynamic import to avoid SSR issues
            const { AudioTranscriber } = await import('@/lib/ai-generator');

            // Record 4 seconds of audio
            const mediaRecorder = new MediaRecorder(streamRef.current);
            const chunks: Blob[] = [];

            mediaRecorder.ondataavailable = (e) => chunks.push(e.data);
            mediaRecorder.onstop = async () => {
                const blob = new Blob(chunks, { type: 'audio/webm' });
                const transcriber = AudioTranscriber.getInstance();
                const text = await transcriber.transcribe(blob);

                if (text && text.trim().length > 2) {
                    console.log("🎤 Detected Speech:", text);
                    // Log specific semantic violation
                    // We modify the risk state context or just log a special event
                    logViolationToServer('VERBAL_ANOMALY', {
                        score: 75,
                        band: 'RED',
                        activeViolations: ['SPEAKING']
                    }, { transcript: text });
                }
                isTranscribing.current = false;
            };

            mediaRecorder.start();
            setTimeout(() => mediaRecorder.stop(), 4000);

        } catch (e) {
            console.error("Transcription pipeline failed", e);
            isTranscribing.current = false;
        }
    };

    const logViolationToServer = async (type: string, currentRisk: RiskState, metadata?: any) => {
        try {
            const user = auth.currentUser;
            if (!user) return;
            const token = await user.getIdToken();

            await fetch('/api/log/violation', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({
                    studentId: user.uid,
                    examId: examId,
                    violationType: type,
                    timestamp: new Date().toISOString(),
                    riskScore: currentRisk.score,
                    riskBand: currentRisk.band,
                    ...metadata
                })
            });
        } catch (e) { console.error("Log error", e); }
    };

    // --- 6. Form Handlers ---

    const submitExam = async () => {
        if (isSubmitting) return;
        setIsSubmitting(true);
        // ... (Similar logic to before, truncated for brevity)
        // For now, simple redirect
        if (document.exitFullscreen) document.exitFullscreen();
        stopWebcam();
        router.push('/dashboard/student/results');
    };

    if (loading) return <div className="h-screen flex items-center justify-center bg-gray-50"><Loader2 className="animate-spin text-blue-600 w-8 h-8" /></div>;

    // --- Render: Calibration Mode ---
    if (isCalibrating) {
        return (
            <div className="h-screen bg-gray-900 text-white flex flex-col items-center justify-center p-6 text-center">
                <Script src="https://cdn.jsdelivr.net/npm/@vladmandic/face-api/dist/face-api.min.js" onLoad={handleFaceApiLoad} />

                <div className="max-w-md w-full space-y-8">
                    <div className="space-y-2">
                        <h1 className="text-3xl font-bold tracking-tight">System Calibration</h1>
                        <p className="text-gray-400">Please sit comfortably, look at the screen, and stay still.</p>
                    </div>

                    <div className="relative mx-auto w-64 h-48 bg-black rounded-2xl overflow-hidden border-2 border-blue-500 shadow-2xl shadow-blue-500/20">
                        <video ref={videoRef} autoPlay muted playsInline className="w-full h-full object-cover transform scale-x-[-1]" />
                        {!faceApiLoaded && <div className="absolute inset-0 flex items-center justify-center"><Loader2 className="animate-spin" /></div>}
                        <div className="absolute bottom-0 left-0 h-1 bg-green-500 transition-all duration-200" style={{ width: `${calibrationProgress}%` }}></div>
                    </div>

                    <div className="space-y-4">
                        <div className="flex justify-between text-sm text-gray-400 font-mono">
                            <span>Analysis Progress</span>
                            <span>{calibrationProgress}%</span>
                        </div>
                        <div className="w-full bg-gray-800 rounded-full h-2.5">
                            <div className="bg-blue-600 h-2.5 rounded-full transition-all duration-300" style={{ width: `${calibrationProgress}%` }}></div>
                        </div>
                    </div>

                    <button
                        onClick={enterFullscreen}
                        className="px-6 py-3 bg-blue-600 hover:bg-blue-500 rounded-lg font-bold w-full transition-all"
                        disabled={calibrationProgress < 100 && !!document.fullscreenElement}
                    >
                        {!document.fullscreenElement ? "Enable Fullscreen to Start" : "Calibrating..."}
                    </button>
                </div>
            </div>
        );
    }

    // --- Render: Exam Mode ---
    return (
        <div className="h-screen flex flex-col bg-gray-50 overflow-hidden select-none">
            {/* 1. Header with Risk Monitor */}
            <header className="bg-white border-b border-gray-200 h-16 flex items-center justify-between px-6 z-40 relative">
                <div className="flex items-center gap-4">
                    <div className="w-10 h-10 bg-blue-600 text-white rounded-lg flex items-center justify-center font-bold">Q</div>
                    <div>
                        <h2 className="font-bold text-gray-900 truncate max-w-[200px]">{examData?.testName}</h2>
                        <div className="flex items-center gap-2 text-xs">
                            <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full font-bold ${riskState.band === 'GREEN' ? 'bg-green-100 text-green-700' :
                                riskState.band === 'AMBER' ? 'bg-yellow-100 text-yellow-700' : 'bg-red-100 text-red-700'
                                }`}>
                                <Activity className="w-3 h-3" /> Risk Score: {riskState.score}
                            </span>
                        </div>
                    </div>
                </div>

                <div className={`px-4 py-1.5 rounded-full font-mono text-lg font-bold text-white shadow-sm flex items-center gap-2 ${timeLeft < 300 ? 'bg-red-500 animate-pulse' : 'bg-gray-900'}`}>
                    <Timer className="w-4 h-4" /> {Math.floor(timeLeft / 60)}:{(timeLeft % 60).toString().padStart(2, '0')}
                </div>

                <div className="flex items-center gap-3">
                    <button onClick={submitExam} className="px-5 py-2 bg-blue-600 text-white rounded-lg font-bold hover:bg-blue-700 text-sm">Submit Exam</button>
                    {/* Webcam PIP */}
                    <div className="w-32 h-24 bg-black rounded-lg overflow-hidden border-2 border-gray-200 relative group">
                        <video ref={videoRef} autoPlay muted playsInline className="w-full h-full object-cover transform scale-x-[-1]" />
                        <div className="absolute inset-0 bg-black/50 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                            <span className="text-white text-xs font-mono">
                                Y:{Math.round(debugPose.yaw)}° P:{Math.round(debugPose.pitch)}°
                            </span>
                        </div>
                    </div>
                </div>
            </header>

            {/* 2. Main Exam Body */}
            <div className="flex flex-1 overflow-hidden">
                {/* Questions */}
                <main className="flex-1 overflow-y-auto p-8 relative">
                    <div className="max-w-3xl mx-auto space-y-8">
                        {/* Risk Alert Overlay */}
                        {riskState.activeViolations.length > 0 && (
                            <div className="bg-red-50 border border-red-200 rounded-xl p-4 flex items-start gap-3 animate-fade-in-down">
                                <div className="p-2 bg-red-100 rounded-lg"><AlertTriangle className="w-5 h-5 text-red-600" /></div>
                                <div>
                                    <h4 className="font-bold text-red-900">Proctoring Alert</h4>
                                    <p className="text-sm text-red-700">Detailed issues: {riskState.activeViolations.join(', ')}</p>
                                    <p className="text-xs text-red-600 mt-1">Please look at the screen and remain silent.</p>
                                </div>
                            </div>
                        )}

                        <div className="bg-white p-8 rounded-2xl shadow-sm border border-gray-100">
                            <div className="mb-6">
                                <span className="text-xs font-bold text-gray-500 uppercase tracking-wider">Question {currentQIndex + 1}</span>
                                <h3 className="text-xl font-medium text-gray-900 mt-2">{examData?.questions[currentQIndex].questionText}</h3>
                            </div>
                            <div className="space-y-3">
                                {examData?.questions[currentQIndex].options.map((opt, i) => (
                                    <label key={i} className={`flex items-center p-4 border rounded-xl cursor-pointer transition-all ${answers[currentQIndex] === opt ? 'border-blue-500 bg-blue-50 ring-1 ring-blue-500' : 'border-gray-200 hover:border-gray-300'}`}>
                                        <input type="radio" name="q" checked={answers[currentQIndex] === opt} onChange={() => setAnswers({ ...answers, [currentQIndex]: opt })} className="w-4 h-4 text-blue-600" />
                                        <span className="ml-3 text-gray-700">{opt}</span>
                                    </label>
                                ))}
                            </div>
                        </div>

                        <div className="flex justify-between pt-4">
                            <button disabled={currentQIndex === 0} onClick={() => setCurrentQIndex(i => i - 1)} className="px-6 py-2.5 bg-white border border-gray-200 rounded-lg font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50">Previous</button>
                            <button onClick={() => setCurrentQIndex(i => Math.min((examData?.questions.length || 1) - 1, i + 1))} className="px-6 py-2.5 bg-gray-900 text-white rounded-lg font-medium hover:bg-black">Next Question</button>
                        </div>
                    </div>
                </main>
            </div>

            {/* 3. Security Overlay for Fullscreen */}
            {!isFullscreen && !isCalibrating && (
                <div className="fixed inset-0 z-50 bg-gray-900/95 backdrop-blur-sm flex flex-col items-center justify-center text-white text-center p-6">
                    <ScanFace className="w-16 h-16 text-red-500 mb-6 animate-pulse" />
                    <h2 className="text-3xl font-bold mb-2">Exam Paused</h2>
                    <p className="text-gray-400 mb-8 max-w-md">You have exited fullscreen mode. This incident has been logged. Please return to the exam environment immediately.</p>
                    <button onClick={enterFullscreen} className="px-8 py-3 bg-red-600 hover:bg-red-700 rounded-lg font-bold transition-all">Return to Exam</button>
                </div>
            )}
        </div>
    );
}
