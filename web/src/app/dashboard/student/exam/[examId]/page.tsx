'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter, useParams } from 'next/navigation';
import { ShieldCheck, Monitor, RefreshCw, Chrome, CheckCircle, Timer, Camera, EyeOff, ShieldAlert, ArrowRight, Loader2 } from 'lucide-react';
import { auth, db } from '@/lib/firebase';
import { onAuthStateChanged } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import StudentSidebar from '@/components/StudentSidebar';

export default function StartExamPage() {
    const params = useParams();
    const examId = params?.examId as string;
    const router = useRouter();

    const [loading, setLoading] = useState(true);
    const [examTitle, setExamTitle] = useState('Loading...');
    const [agreedCamera, setAgreedCamera] = useState(false);
    const [agreedFullscreen, setAgreedFullscreen] = useState(false);

    useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, async (user) => {
            if (!user) {
                router.push('/login');
            } else {
                if (examId) {
                    const docRef = doc(db, 'exams', examId);
                    const snap = await getDoc(docRef);
                    if (snap.exists()) {
                        setExamTitle(snap.data().testName);
                    }
                }
                setLoading(false);
            }
        });
        return () => unsubscribe();
    }, [examId, router]);

    const handleStart = () => {
        if (agreedCamera && agreedFullscreen) {
            router.push(`/dashboard/student/exam/${examId}/attempt`);
        }
    };

    if (loading) return <div className="h-screen flex items-center justify-center"><Loader2 className="animate-spin w-10 h-10 text-blue-600" /></div>;

    return (
        <div className="bg-gray-50 min-h-screen font-sans text-gray-900">
            <StudentSidebar />
            <div className="p-4 sm:ml-64">
                <div className="p-4 mt-10 sm:mt-0">

                    <div className="mb-8">
                        <h1 className="text-3xl font-bold text-gray-900">Instructions: {examTitle}</h1>
                        <p className="text-gray-500 mt-1">Please read carefully before proceeding.</p>
                    </div>

                    <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden mb-8 max-w-4xl mx-auto">
                        <div className="bg-red-400 text-white p-6">
                            <div className="flex items-start">
                                <ShieldCheck className="w-6 h-6 mt-1 mr-3 flex-shrink-0" />
                                <div>
                                    <h3 className="font-bold text-lg mb-1">Important Notice</h3>
                                    <p className="text-white opacity-90">Failure to follow these rules may lead to immediate disqualification. Ensure your environment is secure.</p>
                                </div>
                            </div>
                        </div>

                        <div className="p-8">
                            <h4 className="text-xl font-bold text-gray-900 mb-6 flex items-center">Exam Rules & Regulations</h4>

                            <ul className="space-y-4 text-gray-600 mb-8">
                                <li className="flex items-start"><Monitor className="w-5 h-5 text-blue-500 mt-0.5 mr-3 flex-shrink-0" /><span><strong>Full Screen Mode:</strong> Do not exit or switch tabs. Leaving full-screen will auto-submit.</span></li>
                                <li className="flex items-start"><RefreshCw className="w-5 h-5 text-red-500 mt-0.5 mr-3 flex-shrink-0" /><span><strong>No Refreshing:</strong> Do not refresh the page or click back.</span></li>
                                <li className="flex items-start"><Chrome className="w-5 h-5 text-gray-500 mt-0.5 mr-3 flex-shrink-0" /><span><strong>Browser:</strong> Use Google Chrome.</span></li>
                                <li className="flex items-start"><CheckCircle className="w-5 h-5 text-green-500 mt-0.5 mr-3 flex-shrink-0" /><span><strong>Submission:</strong> Once submitted, you cannot return.</span></li>
                                <li className="flex items-start"><Timer className="w-5 h-5 text-orange-500 mt-0.5 mr-3 flex-shrink-0" /><span><strong>Auto-Submit:</strong> If timer expires, saved responses are submitted.</span></li>
                                <li className="flex items-start"><Camera className="w-5 h-5 text-purple-500 mt-0.5 mr-3 flex-shrink-0" /><span><strong>Webcam Monitoring:</strong> Snapshots will be taken.</span></li>
                                <li className="flex items-start"><EyeOff className="w-5 h-5 text-red-500 mt-0.5 mr-3 flex-shrink-0" /><span><strong>Behavior:</strong> Do not look away. No phones. No other people.</span></li>
                                <li className="flex items-start"><ShieldAlert className="w-5 h-5 text-red-600 mt-0.5 mr-3 flex-shrink-0" /><span><strong>Anti-Cheating:</strong> Violations are logged.</span></li>
                            </ul>

                            <div className="space-y-4 mb-8 text-left bg-gray-50 p-4 rounded-xl text-sm border border-gray-100">
                                <label className="flex items-start gap-3 cursor-pointer">
                                    <input type="checkbox" checked={agreedCamera} onChange={e => setAgreedCamera(e.target.checked)} className="mt-1 w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500" />
                                    <span className="text-gray-600">I allow camera and microphone access for proctoring.</span>
                                </label>
                                <label className="flex items-start gap-3 cursor-pointer">
                                    <input type="checkbox" checked={agreedFullscreen} onChange={e => setAgreedFullscreen(e.target.checked)} className="mt-1 w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500" />
                                    <span className="text-gray-600">I understand that exiting full-screen mode will be recorded as a violation.</span>
                                </label>
                            </div>

                            <div className="flex justify-center">
                                <button
                                    disabled={!agreedCamera || !agreedFullscreen}
                                    onClick={handleStart}
                                    className="px-12 py-4 bg-gray-900 hover:bg-black disabled:bg-gray-300 disabled:cursor-not-allowed text-white text-lg font-bold rounded-lg shadow-lg flex items-center transition-all"
                                >
                                    Begin Assessment <ArrowRight className="w-5 h-5 ml-2" />
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
