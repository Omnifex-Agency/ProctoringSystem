'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { db, auth } from '@/lib/firebase';
import { collection, getDocs } from 'firebase/firestore';
import { onAuthStateChanged } from 'firebase/auth';
import AdminSidebar from "@/components/AdminSidebar";
import { FileText, Calendar, Clock, Loader2 } from "lucide-react";

export default function AdminExamsPage() {
    const [exams, setExams] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const router = useRouter();

    useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, (user) => {
            if (!user) {
                router.push('/login');
            } else {
                fetchExams();
            }
        });
        return () => unsubscribe();
    }, [router]);

    const fetchExams = async () => {
        try {
            const snapshot = await getDocs(collection(db, 'exams'));
            const list = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
            setExams(list);
        } catch (error) {
            console.error(error);
        } finally {
            setLoading(false);
        }
    };

    if (loading) return <div className="h-screen flex items-center justify-center bg-gray-50"><Loader2 className="animate-spin w-10 h-10 text-blue-600" /></div>;

    return (
        <div className="bg-gray-50 min-h-screen font-sans text-gray-900">
            <AdminSidebar />
            <div className="p-4 sm:ml-64">
                <div className="p-4 mt-10 sm:mt-0">
                    <div className="mb-6">
                        <h1 className="text-3xl font-bold text-gray-900">All Exams</h1>
                        <p className="text-gray-500 mt-1">Global view of all scheduled assessments.</p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {exams.map((exam: any) => (
                            <div key={exam.id} className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
                                <h3 className="text-lg font-bold text-gray-900 mb-2">{exam.testName}</h3>
                                <p className="text-sm text-gray-500 mb-4 line-clamp-2">{exam.description || 'No description provided.'}</p>

                                <div className="space-y-2 text-sm text-gray-600">
                                    <div className="flex items-center gap-2">
                                        <Calendar className="w-4 h-4 text-blue-500" />
                                        <span>{new Date(exam.startDateTime).toLocaleDateString()}</span>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <Clock className="w-4 h-4 text-purple-500" />
                                        <span>{exam.duration} Minutes</span>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <FileText className="w-4 h-4 text-green-500" />
                                        <span>{exam.questions?.length || 0} Questions</span>
                                    </div>
                                </div>
                                <div className="mt-4 pt-4 border-t border-gray-100 flex justify-between items-center text-xs text-gray-400">
                                    <span>ID: {exam.id.slice(0, 8)}...</span>
                                    <span className="bg-gray-100 px-2 py-1 rounded">Active</span>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </div>
    );
}
