'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { db, auth } from '@/lib/firebase';
import { collection, getDocs, query, where, doc, getDoc } from 'firebase/firestore';
import { onAuthStateChanged } from 'firebase/auth';
import StudentSidebar from '@/components/StudentSidebar';
import { Home, ChevronRight, Loader2 } from 'lucide-react';

interface Result {
    id: string; // submission Id
    examTitle: string;
    examDate: string; // formatted
    score: string | number;
    submittedAt: string; // formatted
    submittedDate: Date; // for sorting
}

export default function ResultsPage() {
    const [loading, setLoading] = useState(true);
    const [results, setResults] = useState<Result[]>([]);
    const router = useRouter();

    useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, async (user) => {
            if (!user) {
                router.push('/login');
            } else {
                fetchResults(user);
            }
        });
        return () => unsubscribe();
    }, [router]);

    const fetchResults = async (user: any) => {
        try {
            // Fetch all exams first to get metadata
            const appsSnap = await getDocs(collection(db, 'exams'));
            const myResults: Result[] = [];

            // Iterate exams to find submissions (Same logic as legacy)
            for (const examDoc of appsSnap.docs) {
                const examData = examDoc.data();
                const subRef = collection(db, `exams/${examDoc.id}/submissions`);
                const q = query(subRef, where('studentEmail', '==', user.email));
                const subSnap = await getDocs(q);

                subSnap.forEach(sub => {
                    const sData = sub.data();
                    const submitDate = new Date(sData.submittedAt);
                    const examDate = examData.startDateTime ? new Date(examData.startDateTime) : null;

                    myResults.push({
                        id: sub.id,
                        examTitle: sData.examTitle || examData.testName || 'Untitled Exam',
                        score: sData.totalScore ?? '-',
                        submittedDate: submitDate,
                        submittedAt: submitDate.toLocaleString('en-GB'),
                        examDate: examDate ? examDate.toLocaleString('en-GB') : '-'
                    });
                });
            }

            myResults.sort((a, b) => b.submittedDate.getTime() - a.submittedDate.getTime());
            setResults(myResults);
            setLoading(false);
        } catch (e) {
            console.error("Results Fetch Error", e);
            setLoading(false);
        }
    };

    if (loading) return <div className="h-screen flex items-center justify-center bg-gray-50"><Loader2 className="w-10 h-10 animate-spin text-blue-600" /></div>;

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
                                <li>Results</li>
                            </ol>
                        </nav>
                        <h1 className="text-3xl font-bold text-gray-900">My Results</h1>
                        <p className="text-gray-500 mt-1">Check your performance and scores across exams.</p>
                    </div>

                    <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
                        <div className="overflow-x-auto">
                            <table className="w-full text-sm text-left text-gray-500">
                                <thead className="text-xs text-gray-700 uppercase bg-green-50">
                                    <tr>
                                        <th className="px-6 py-3">#</th>
                                        <th className="px-6 py-3">Exam Title</th>
                                        <th className="px-6 py-3">Exam Date</th>
                                        <th className="px-6 py-3 text-center">Score</th>
                                        <th className="px-6 py-3 text-right">Submitted At</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {results.length > 0 ? results.map((res, i) => (
                                        <tr key={res.id} className="bg-white border-b hover:bg-gray-50">
                                            <td className="px-6 py-4 font-medium text-gray-900">{i + 1}</td>
                                            <td className="px-6 py-4 font-medium text-gray-900">{res.examTitle}</td>
                                            <td className="px-6 py-4">{res.examDate}</td>
                                            <td className="px-6 py-4 text-center">
                                                <span className="bg-green-100 text-green-800 text-xs font-semibold px-2.5 py-0.5 rounded border border-green-400">
                                                    {res.score}
                                                </span>
                                            </td>
                                            <td className="px-6 py-4 text-right">{res.submittedAt}</td>
                                        </tr>
                                    )) : (
                                        <tr>
                                            <td colSpan={5} className="px-6 py-8 text-center text-gray-500">No exam results found.</td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
