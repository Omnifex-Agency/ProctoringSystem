'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { auth } from '@/lib/firebase';
import { onAuthStateChanged } from 'firebase/auth';
import Sidebar from '@/components/StudentSidebar';
import { Home, Loader2, ShieldAlert } from 'lucide-react';
import Link from 'next/link';
import ViolationsList from '@/components/student/ViolationsList';

export default function StudentViolationsPage() {
    const [loading, setLoading] = useState(true);
    const [violations, setViolations] = useState([]);
    const router = useRouter();

    useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, async (user) => {
            if (!user) {
                router.push('/login');
            } else {
                try {
                    // Client-side fetching ensures this page works even if server-side Admin SDK
                    // is not configured with a private key.
                    const { collection, getDocs, query, where } = await import('firebase/firestore');
                    const { db } = await import('@/lib/firebase');

                    // 1. Get All Exams
                    const examsSnap = await getDocs(collection(db, 'exams'));

                    const allViolations: any[] = [];
                    // 2. Iterate and finding violations for this user
                    for (const examDoc of examsSnap.docs) {
                        const examData = examDoc.data();
                        const vCol = collection(db, `exams/${examDoc.id}/violations`);
                        const q = query(vCol, where('studentEmail', '==', user.email));
                        const vSnap = await getDocs(q);

                        vSnap.forEach(v => {
                            allViolations.push({
                                id: v.id,
                                examId: examDoc.id,
                                examTitle: examData.testName || 'Unknown Exam',
                                ...v.data()
                            });
                        });
                    }

                    // Sort desc
                    allViolations.sort((a, b) => new Date(b.detectedAt).getTime() - new Date(a.detectedAt).getTime());
                    setViolations(allViolations as any);

                } catch (e) {
                    console.error("Fetch error", e);
                } finally {
                    setLoading(false);
                }
            }
        });
        return () => unsubscribe();
    }, [router]);

    if (loading) return <div className="h-screen flex items-center justify-center bg-gray-50"><Loader2 className="animate-spin w-10 h-10 text-blue-600" /></div>;

    return (
        <div className="bg-gray-50 min-h-screen font-sans text-gray-900">
            <Sidebar />
            <div className="p-4 sm:ml-64">
                <div className="p-4 mt-10 sm:mt-0">
                    <div className="mb-8">
                        <nav className="flex mb-2 text-sm text-gray-500">
                            <ol className="inline-flex items-center space-x-1">
                                <li className="flex items-center hover:text-blue-600"><Home className="w-3 h-3 mr-1" /> Home</li>
                                <li><span className="mx-2">/</span></li>
                                <li>Violations</li>
                            </ol>
                        </nav>
                        <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-2">
                            <ShieldAlert className="w-8 h-8 text-red-600" /> Compliance Record
                        </h1>
                        <p className="text-gray-500 mt-1">Detailed log of all automated proctoring flags.</p>
                    </div>

                    <ViolationsList violations={violations} />
                </div>
            </div>
        </div>
    );
}
