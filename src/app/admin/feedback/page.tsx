'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { db, auth } from '@/lib/firebase';
import { collection, getDocs, orderBy, query } from 'firebase/firestore';
import { onAuthStateChanged } from 'firebase/auth';
import AdminSidebar from "@/components/AdminSidebar";
import { MessageSquare, User, Loader2 } from "lucide-react";

export default function AdminFeedbackPage() {
    const [feedbacks, setFeedbacks] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const router = useRouter();

    useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, (user) => {
            if (!user) {
                router.push('/login');
            } else {
                fetchFeedbacks();
            }
        });
        return () => unsubscribe();
    }, [router]);

    const fetchFeedbacks = async () => {
        try {
            // Check if collection exists implicitly by query
            const q = query(collection(db, 'feedbacks'), orderBy('createdAt', 'desc'));
            const snapshot = await getDocs(q);
            const list = snapshot.docs.map(doc => {
                const d = doc.data();
                return {
                    id: doc.id,
                    ...d,
                    createdAt: d.createdAt?.toDate?.()?.toISOString() || d.createdAt || new Date().toISOString()
                };
            });
            setFeedbacks(list);
        } catch (error) {
            console.error("Error fetching feedback", error);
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
                        <h1 className="text-3xl font-bold text-gray-900">User Feedbacks</h1>
                        <p className="text-gray-500 mt-1">Review feedback and support requests.</p>
                    </div>

                    <div className="space-y-4">
                        {feedbacks.length > 0 ? feedbacks.map((item: any) => (
                            <div key={item.id} className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 flex flex-col md:flex-row gap-4">
                                <div className="flex-shrink-0">
                                    <div className="w-10 h-10 bg-blue-50 rounded-full flex items-center justify-center text-blue-600">
                                        <MessageSquare className="w-5 h-5" />
                                    </div>
                                </div>
                                <div className="flex-1">
                                    <div className="flex justify-between items-start mb-2">
                                        <h3 className="font-bold text-gray-900">{item.subject || 'No Subject'}</h3>
                                        <span className="text-xs text-gray-400">{new Date(item.createdAt).toLocaleDateString()}</span>
                                    </div>
                                    <p className="text-gray-600 text-sm mb-3">{item.message}</p>

                                    <div className="flex items-center gap-2 text-xs text-gray-400">
                                        <User className="w-3 h-3" />
                                        <span>{item.userEmail || 'Anonymous'}</span>
                                    </div>
                                </div>
                            </div>
                        )) : (
                            <div className="text-center py-20 bg-white rounded-xl border border-gray-100">
                                <MessageSquare className="w-10 h-10 text-gray-300 mx-auto mb-4" />
                                <h3 className="text-lg font-medium text-gray-900">No Feedback Yet</h3>
                                <p className="text-gray-500">When users submit feedback, it will appear here.</p>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}
