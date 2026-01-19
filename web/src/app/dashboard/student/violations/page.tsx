'use client';

import { useState, useEffect } from 'react';
import StudentSidebar from '@/components/StudentSidebar';
import { AlertTriangle, ShieldCheck, Loader2, Home } from 'lucide-react';
import { onAuthStateChanged } from 'firebase/auth';
import { auth, db } from '@/lib/firebase';
import { collection, getDocs, query, where } from 'firebase/firestore';
import { useRouter } from 'next/navigation';

interface Violation {
    id: string;
    examId: string;
    examTitle: string;
    type: string;
    message: string;
    timestamp: string;
    timestampDate: Date;
}

export default function ViolationsPage() {
    const [loading, setLoading] = useState(true);
    const [violations, setViolations] = useState<Violation[]>([]);
    const router = useRouter();

    useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, async (user) => {
            if (!user) {
                router.push('/login');
            } else {
                await fetchViolations(user);
            }
        });
        return () => unsubscribe();
    }, [router]);

    const fetchViolations = async (user: any) => {
        try {
            // Fetch all exams first
            const examsSnap = await getDocs(collection(db, 'exams'));
            const allViolations: Violation[] = [];

            // Iterate through each exam to find violations for this student
            for (const examDoc of examsSnap.docs) {
                const examData = examDoc.data();
                const violationsRef = collection(db, `exams/${examDoc.id}/violations`);

                // Query violations for this student (by email or UID)
                const q = query(
                    violationsRef,
                    where('studentEmail', '==', user.email)
                );
                const violationsSnap = await getDocs(q);

                violationsSnap.forEach(violationDoc => {
                    const vData = violationDoc.data();
                    const timestampDate = new Date(vData.timestamp);

                    allViolations.push({
                        id: violationDoc.id,
                        examId: examDoc.id,
                        examTitle: examData.testName || 'Untitled Exam',
                        type: vData.type || 'UNKNOWN',
                        message: vData.message || 'Violation detected',
                        timestamp: timestampDate.toLocaleString('en-GB'),
                        timestampDate: timestampDate
                    });
                });
            }

            // Sort by timestamp (most recent first)
            allViolations.sort((a, b) => b.timestampDate.getTime() - a.timestampDate.getTime());
            setViolations(allViolations);
            setLoading(false);
        } catch (e) {
            console.error("Violations Fetch Error", e);
            setLoading(false);
        }
    };

    const getViolationBadge = (type: string) => {
        const badges: { [key: string]: { label: string; color: string } } = {
            'NO_FACE': { label: 'No Face Detected', color: 'bg-red-100 text-red-800 border-red-400' },
            'NO_FACE_PROLONGED': { label: 'No Face Detected', color: 'bg-red-100 text-red-800 border-red-400' },
            'MULTIPLE_FACES': { label: 'Multiple Faces', color: 'bg-orange-100 text-orange-800 border-orange-400' },
            'EXIT_FS': { label: 'Exited Fullscreen', color: 'bg-yellow-100 text-yellow-800 border-yellow-400' },
            'EXIT_FULLSCREEN': { label: 'Exited Fullscreen', color: 'bg-yellow-100 text-yellow-800 border-yellow-400' },
            'FOCUS_LOST': { label: 'Focus Lost', color: 'bg-purple-100 text-purple-800 border-purple-400' },
            'VOICE_ACTIVITY': { label: 'Voice Detected', color: 'bg-blue-100 text-blue-800 border-blue-400' },
            'FACE_TOO_FAR': { label: 'Face Too Far', color: 'bg-orange-100 text-orange-800 border-orange-400' },
            'FACE_TOO_CLOSE': { label: 'Face Too Close', color: 'bg-orange-100 text-orange-800 border-orange-400' },
            'FACE_OFF_CENTER': { label: 'Looking Away', color: 'bg-yellow-100 text-yellow-800 border-yellow-400' },
            'UNKNOWN': { label: 'Unknown', color: 'bg-gray-100 text-gray-800 border-gray-400' }
        };

        const badge = badges[type] || badges['UNKNOWN'];
        return (
            <span className={`text-xs font-semibold px-2.5 py-0.5 rounded border ${badge.color}`}>
                {badge.label}
            </span>
        );
    };

    if (loading) {
        return (
            <div className="h-screen flex items-center justify-center bg-gray-50">
                <Loader2 className="w-10 h-10 animate-spin text-blue-600" />
            </div>
        );
    }

    return (
        <div className="bg-gray-50 min-h-screen font-sans text-gray-900">
            <StudentSidebar />
            <div className="p-4 sm:ml-64">
                <div className="p-4 mt-10 sm:mt-0">

                    {/* Header */}
                    <div className="mb-8">
                        <nav className="flex mb-4 text-sm text-gray-500">
                            <ol className="inline-flex items-center space-x-1 md:space-x-3">
                                <li className="flex items-center hover:text-blue-600">
                                    <Home className="w-4 h-4 me-2" /> Home
                                </li>
                                <li><span className="mx-2">/</span></li>
                                <li>Violations</li>
                            </ol>
                        </nav>
                        <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-3">
                            <AlertTriangle className="w-8 h-8 text-orange-500" />
                            Violation History
                        </h1>
                        <p className="text-gray-500 mt-1">Record of integrity flags raised during your assessments.</p>
                    </div>

                    {violations.length > 0 ? (
                        <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
                            <div className="overflow-x-auto">
                                <table className="w-full text-sm text-left text-gray-500">
                                    <thead className="text-xs text-gray-700 uppercase bg-orange-50">
                                        <tr>
                                            <th className="px-6 py-3">#</th>
                                            <th className="px-6 py-3">Exam Title</th>
                                            <th className="px-6 py-3">Violation Type</th>
                                            <th className="px-6 py-3">Message</th>
                                            <th className="px-6 py-3 text-right">Timestamp</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {violations.map((violation, i) => (
                                            <tr key={violation.id} className="bg-white border-b hover:bg-gray-50">
                                                <td className="px-6 py-4 font-medium text-gray-900">{i + 1}</td>
                                                <td className="px-6 py-4 font-medium text-gray-900">{violation.examTitle}</td>
                                                <td className="px-6 py-4">{getViolationBadge(violation.type)}</td>
                                                <td className="px-6 py-4">{violation.message}</td>
                                                <td className="px-6 py-4 text-right">{violation.timestamp}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    ) : (
                        <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-12 text-center">
                            <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6">
                                <ShieldCheck className="w-10 h-10 text-green-600" />
                            </div>
                            <h2 className="text-2xl font-bold text-gray-900 mb-2">Great Job!</h2>
                            <p className="text-gray-500 max-w-md mx-auto">
                                You have no recorded violations. Keep up the good work and maintain integrity in all your upcoming exams.
                            </p>
                        </div>
                    )}

                </div>
            </div>
        </div>
    );
}
