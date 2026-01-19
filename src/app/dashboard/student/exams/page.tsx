'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { db, auth } from '@/lib/firebase';
import { collection, getDocs, doc, getDoc, query, orderBy } from 'firebase/firestore';
import { onAuthStateChanged } from 'firebase/auth';
import Sidebar from '@/components/StudentSidebar';
import { FileText, Calendar, Clock, ChevronRight, Loader2, Home, PlayCircle } from 'lucide-react';

interface Exam {
    id: string;
    testName: string;
    duration: number;
    startDateTime: string;
    endDateTime: string;
}

export default function StudentExamsPage() {
    const [loading, setLoading] = useState(true);
    const [exams, setExams] = useState<Exam[]>([]);
    const router = useRouter();

    useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, async (user) => {
            if (!user) {
                router.push('/login');
                return;
            }
            fetchExams();
        });
        return () => unsubscribe();
    }, [router]);

    const fetchExams = async () => {
        try {
            const snap = await getDocs(collection(db, 'exams'));
            const list: Exam[] = snap.docs.map(d => ({ id: d.id, ...d.data() } as Exam));

            // Sort by start date asc (upcoming first)
            list.sort((a, b) => new Date(a.startDateTime).getTime() - new Date(b.startDateTime).getTime());

            setExams(list);
            setLoading(false);
        } catch (error) {
            console.error("Error fetching exams:", error);
            setLoading(false);
        }
    };

    const isExamActive = (start: string, end: string) => {
        const now = new Date();
        const s = new Date(start);
        const e = new Date(end);
        // Allow starting shortly before? No, strict.
        // Allow starting if within window
        return now >= s && now <= e;
    };

    const isExamFuture = (start: string) => new Date(start) > new Date();
    const isExamPassed = (end: string) => new Date(end) < new Date();

    if (loading) return <div className="h-screen flex items-center justify-center bg-gray-50"><Loader2 className="animate-spin w-10 h-10 text-blue-600" /></div>;

    return (
        <div className="bg-gray-50 min-h-screen font-sans text-gray-900">
            <Sidebar />
            <div className="p-4 sm:ml-64">
                <div className="p-4 mt-10 sm:mt-0">

                    {/* Header */}
                    <div className="mb-8">
                        <nav className="flex mb-2 text-sm text-gray-500">
                            <ol className="inline-flex items-center space-x-1 md:space-x-3">
                                <li className="flex items-center hover:text-blue-600">
                                    <Home className="w-4 h-4 mr-2" /> <Link href="/dashboard/student">Home</Link>
                                </li>
                                <li><span className="mx-2">/</span></li>
                                <li>Available Exams</li>
                            </ol>
                        </nav>
                        <h1 className="text-3xl font-bold text-gray-900">Exam Schedule</h1>
                        <p className="text-gray-500 mt-1">View all upcoming and active examinations.</p>
                    </div>

                    {/* Exam List */}
                    <div className="space-y-4">
                        {exams.length > 0 ? exams.map(exam => {
                            const active = isExamActive(exam.startDateTime, exam.endDateTime);
                            const future = isExamFuture(exam.startDateTime);
                            const passed = isExamPassed(exam.endDateTime);

                            if (passed) return null; // Hide old exams from schedule OR move to bottom

                            return (
                                <div key={exam.id} className={`bg-white rounded-xl shadow-sm border p-6 flex flex-col md:flex-row items-center justify-between transition-all ${active ? 'border-blue-500 ring-1 ring-blue-500 shadow-md' : 'border-gray-200'}`}>
                                    <div className="flex items-start w-full md:w-auto mb-4 md:mb-0">
                                        <div className={`p-3 rounded-lg mr-4 ${active ? 'bg-blue-100 text-blue-600' : 'bg-gray-100 text-gray-500'}`}>
                                            <FileText className="w-8 h-8" />
                                        </div>
                                        <div>
                                            <h3 className="text-lg font-bold text-gray-900">{exam.testName}</h3>
                                            <div className="flex flex-col sm:flex-row sm:items-center gap-3 mt-2 text-sm text-gray-500">
                                                <div className="flex items-center"><Calendar className="w-4 h-4 mr-1.5" /> {new Date(exam.startDateTime).toLocaleDateString()}</div>
                                                <div className="flex items-center"><Clock className="w-4 h-4 mr-1.5" /> {new Date(exam.startDateTime).toLocaleTimeString()} - {new Date(exam.endDateTime).toLocaleTimeString()}</div>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="w-full md:w-auto flex flex-col items-end gap-2">
                                        {active ? (
                                            <Link href={`/dashboard/student/exam/${exam.id}`} className="w-full md:w-auto px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-lg shadow-sm flex items-center justify-center animate-pulse">
                                                <PlayCircle className="w-4 h-4 mr-2" /> Start Exam
                                            </Link>
                                        ) : future ? (
                                            <button disabled className="w-full md:w-auto px-6 py-2.5 bg-gray-100 text-gray-400 font-medium rounded-lg cursor-not-allowed border border-gray-200">
                                                Upcoming
                                            </button>
                                        ) : (
                                            <span className="text-sm text-gray-400 font-medium px-4">Expired</span>
                                        )}
                                    </div>
                                </div>
                            );
                        }) : (
                            <div className="text-center py-12 bg-white rounded-xl border border-dashed border-gray-300">
                                <p className="text-gray-500">No exams scheduled currently.</p>
                            </div>
                        )}

                        {/* Show passed exams if needed? For now just showing active/future as per UX best practices for "Schedule" */}
                    </div>
                </div>
            </div>
        </div>
    );
}
