'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { db, auth } from '@/lib/firebase';
import { collection, getDocs, doc, getDoc, query, where, orderBy } from 'firebase/firestore';
import { onAuthStateChanged } from 'firebase/auth';
import Sidebar from '@/components/ProfSidebar';
import { FileText, Plus, Calendar, Clock, ChevronRight, Loader2, Home } from 'lucide-react';

interface Exam {
    id: string;
    testName: string;
    duration: number;
    startDateTime: string;
    createdAt?: any;
    questions?: any[];
}

export default function MyExamsPage() {
    const [loading, setLoading] = useState(true);
    const [exams, setExams] = useState<Exam[]>([]);
    const router = useRouter();

    useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, async (user) => {
            if (!user) {
                router.push('/login');
                return;
            }
            fetchExams(user);
        });
        return () => unsubscribe();
    }, [router]);

    const fetchExams = async (user: any) => {
        try {
            // Firestore index requirement possible here if using compound query
            // Just client side filter for simplicity if small data, or simple query
            const q = query(
                collection(db, 'exams'),
                where('createdBy', '==', user.uid)
            );

            const snap = await getDocs(q);
            const list: Exam[] = snap.docs.map(d => ({ id: d.id, ...d.data() } as Exam));

            // Client side sort by start date desc
            list.sort((a, b) => new Date(b.startDateTime).getTime() - new Date(a.startDateTime).getTime());

            setExams(list);
            setLoading(false);
        } catch (error) {
            console.error("Error fetching exams:", error);
            setLoading(false);
        }
    };

    if (loading) return <div className="h-screen flex items-center justify-center bg-gray-50"><Loader2 className="animate-spin w-10 h-10 text-blue-600" /></div>;

    return (
        <div className="bg-gray-50 min-h-screen font-sans text-gray-900">
            <Sidebar />
            <div className="p-4 sm:ml-64">
                <div className="p-4 mt-10 sm:mt-0">

                    {/* Header */}
                    <div className="mb-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div>
                            <nav className="flex mb-2 text-sm text-gray-500">
                                <ol className="inline-flex items-center space-x-1 md:space-x-3">
                                    <li className="flex items-center hover:text-blue-600">
                                        <Home className="w-4 h-4 mr-2" /> <Link href="/dashboard/professor">Home</Link>
                                    </li>
                                    <li><span className="mx-2">/</span></li>
                                    <li>My Exams</li>
                                </ol>
                            </nav>
                            <h1 className="text-3xl font-bold text-gray-900">My Exams</h1>
                            <p className="text-gray-500 mt-1">Manage and monitor all your created assessments.</p>
                        </div>
                        <Link href="/dashboard/professor/create-exam" className="text-white bg-blue-700 hover:bg-blue-800 font-medium rounded-lg text-sm px-5 py-2.5 flex items-center w-fit shadow-sm">
                            <Plus className="w-4 h-4 mr-2" /> Create New Exam
                        </Link>
                    </div>

                    {/* Exam List */}
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {exams.length > 0 ? exams.map(exam => (
                            <div key={exam.id} className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 hover:shadow-md transition-shadow flex flex-col">
                                <div className="flex items-start justify-between mb-4">
                                    <div className="p-2 bg-blue-50 text-blue-600 rounded-lg">
                                        <FileText className="w-6 h-6" />
                                    </div>
                                    <span className={`text-xs font-semibold px-2.5 py-0.5 rounded ${new Date(exam.startDateTime) > new Date() ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'}`}>
                                        {new Date(exam.startDateTime) > new Date() ? 'Upcoming' : 'Completed'}
                                    </span>
                                </div>
                                <h3 className="text-lg font-bold text-gray-900 mb-2 line-clamp-1" title={exam.testName}>{exam.testName}</h3>

                                <div className="space-y-2 text-sm text-gray-500 mb-6 flex-1">
                                    <div className="flex items-center">
                                        <Calendar className="w-4 h-4 mr-2 opacity-70" />
                                        {new Date(exam.startDateTime).toLocaleDateString()} at {new Date(exam.startDateTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                    </div>
                                    <div className="flex items-center">
                                        <Clock className="w-4 h-4 mr-2 opacity-70" />
                                        {exam.duration} Minutes
                                    </div>
                                    <div className="flex items-center">
                                        <span className="font-medium text-gray-700 mr-1">{exam.questions?.length || 0}</span> Questions
                                    </div>
                                </div>

                                <Link href={`/dashboard/professor/exam/${exam.id}`} className="w-full flex items-center justify-center px-4 py-2 border border-gray-200 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50 hover:text-blue-600 transition-colors">
                                    Manage & View Results <ChevronRight className="w-4 h-4 ml-1" />
                                </Link>
                            </div>
                        )) : (
                            <div className="col-span-full flex flex-col items-center justify-center p-12 bg-white rounded-xl border border-dashed border-gray-300">
                                <div className="p-4 bg-gray-50 rounded-full mb-4">
                                    <FileText className="w-8 h-8 text-gray-400" />
                                </div>
                                <h3 className="text-lg font-medium text-gray-900">No exams yet</h3>
                                <p className="text-gray-500 mb-6 text-center max-w-sm">Create your first exam to start monitoring students.</p>
                                <Link href="/dashboard/professor/create-exam" className="text-blue-600 hover:text-blue-700 font-medium text-sm">Create New Exam &rarr;</Link>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}
