'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { db, auth } from '@/lib/firebase';
import { collection, getDocs, doc, getDoc } from 'firebase/firestore';
import { onAuthStateChanged } from 'firebase/auth';
import Sidebar from '@/components/ProfSidebar';
import { FileText, Users, Calendar, Plus, CheckCircle, Loader2, Home, ChevronRight } from 'lucide-react';

interface Exam {
    id: string;
    testName: string;
    duration: number;
    startDateTime: string;
    createdBy?: string;
    createdAt?: any;
}

interface Submission {
    examTitle: string;
    studentName: string;
    date: Date;
    score: number;
}

export default function ProfessorDashboard() {
    const [loading, setLoading] = useState(true);
    const [user, setUser] = useState<any>(null);
    const [stats, setStats] = useState({ total: 0, responses: 0, upcoming: 0 });
    const [recentExams, setRecentExams] = useState<Exam[]>([]);
    const [activities, setActivities] = useState<Submission[]>([]);
    const router = useRouter();

    useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
            if (!currentUser) {
                router.push('/login');
                return;
            }

            const userDoc = await getDoc(doc(db, 'users', currentUser.uid));
            if (userDoc.exists()) {
                setUser({ ...currentUser, ...userDoc.data() });
            } else {
                setUser(currentUser);
            }

            fetchDashboardData(currentUser);
        });
        return () => unsubscribe();
    }, [router]);

    const fetchDashboardData = async (currentUser: any) => {
        try {
            const examsSnap = await getDocs(collection(db, 'exams'));
            const now = new Date();

            let total = 0;
            let upcoming = 0;
            let responses = 0;
            const myExams: Exam[] = [];
            const recentSubs: Submission[] = [];

            for (const examDoc of examsSnap.docs) {
                const data = examDoc.data() as Omit<Exam, 'id'>;

                // Filter by creator
                if (data.createdBy && data.createdBy !== currentUser.uid && data.createdBy !== currentUser.email) {
                    continue;
                }

                total++;
                if (data.startDateTime && new Date(data.startDateTime) > now) {
                    upcoming++;
                }

                myExams.push({ id: examDoc.id, ...data });

                // Get submissions usually requires a subcollection fetch per exam
            }

            // Sort exams by date (mock sort if createdAt missing)
            myExams.sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));

            setStats({ total, upcoming, responses });
            setRecentExams(myExams.slice(0, 3));
            setActivities(recentSubs);
            setLoading(false);
        } catch (error) {
            console.error("Error fetching dashboard:", error);
            setLoading(false);
        }
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center min-h-screen bg-gray-50">
                <Loader2 className="w-10 h-10 animate-spin text-blue-600" />
            </div>
        );
    }

    return (
        <div className="bg-gray-50 min-h-screen font-sans text-gray-900">
            <Sidebar />

            <div className="p-4 sm:ml-64">
                <div className="p-4 mt-10 sm:mt-0">

                    {/* Header */}
                    <div className="mb-8">
                        <nav className="flex mb-4" aria-label="Breadcrumb">
                            <ol className="inline-flex items-center space-x-1 md:space-x-3 text-sm font-medium text-gray-500">
                                <li className="inline-flex items-center hover:text-blue-600">
                                    <Home className="w-4 h-4 me-2" /> Home
                                </li>
                                <li>
                                    <div className="flex items-center">
                                        <ChevronRight className="w-4 h-4 mx-1" /> Dashboard
                                    </div>
                                </li>
                            </ol>
                        </nav>
                        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                            <div>
                                <h1 className="text-3xl font-bold text-gray-900">Welcome, {user?.displayName || user?.username || 'Professor'}</h1>
                                <p className="text-gray-500 mt-1">Manage exams and monitor student progress.</p>
                            </div>
                            <Link href="/dashboard/professor/create-exam" className="text-white bg-blue-700 hover:bg-blue-800 focus:ring-4 focus:ring-blue-300 font-medium rounded-lg text-sm px-5 py-2.5 flex items-center shadow-sm">
                                <Plus className="w-4 h-4 mr-2" /> Create New Exam
                            </Link>
                        </div>
                    </div>

                    {/* Stats Grid */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
                        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 flex items-start space-x-4 hover:shadow-md transition-shadow">
                            <div className="p-3 rounded-lg bg-blue-50 text-blue-600"><FileText className="w-8 h-8" /></div>
                            <div>
                                <h3 className="text-lg font-semibold text-gray-900">Total Exams</h3>
                                <p className="text-3xl font-bold text-gray-900 mt-2">{stats.total}</p>
                                <p className="text-xs text-gray-500">Created by you</p>
                            </div>
                        </div>
                        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 flex items-start space-x-4 hover:shadow-md transition-shadow">
                            <div className="p-3 rounded-lg bg-green-50 text-green-600"><Users className="w-8 h-8" /></div>
                            <div>
                                <h3 className="text-lg font-semibold text-gray-900">Total Responses</h3>
                                <p className="text-3xl font-bold text-gray-900 mt-2">{stats.responses}</p>
                                <p className="text-xs text-gray-500">Submissions received</p>
                            </div>
                        </div>
                        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 flex items-start space-x-4 hover:shadow-md transition-shadow">
                            <div className="p-3 rounded-lg bg-purple-50 text-purple-600"><Calendar className="w-8 h-8" /></div>
                            <div>
                                <h3 className="text-lg font-semibold text-gray-900">Upcoming</h3>
                                <p className="text-3xl font-bold text-gray-900 mt-2">{stats.upcoming}</p>
                                <p className="text-xs text-gray-500">Scheduled exams</p>
                            </div>
                        </div>
                    </div>

                    {/* Detailed Sections */}
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-8">
                        {/* Recent Exams */}
                        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
                            <div className="flex items-center justify-between mb-4">
                                <h3 className="text-lg font-bold text-gray-900">Your Recent Exams</h3>
                                <Link href="/dashboard/professor/exams" className="text-sm font-medium text-blue-600 hover:text-blue-500">View all</Link>
                            </div>
                            <div className="space-y-4">
                                {recentExams.length > 0 ? recentExams.map((ex) => (
                                    <div key={ex.id} className="flex items-center justify-between p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors">
                                        <div>
                                            <h4 className="font-medium text-gray-900">{ex.testName}</h4>
                                            <p className="text-sm text-gray-500">
                                                {ex.startDateTime ? new Date(ex.startDateTime).toLocaleDateString() : 'No Date'} • {ex.duration} mins
                                            </p>
                                        </div>
                                        <Link href={`/dashboard/professor/exam/${ex.id}`} className="text-blue-600 text-xs hover:underline font-medium">Manage</Link>
                                    </div>
                                )) : (
                                    <p className="text-sm text-center text-gray-400 py-4">No exams found. Create one to get started.</p>
                                )}
                            </div>
                        </div>

                        {/* Activity Feed */}
                        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
                            <h3 className="text-lg font-bold text-gray-900 mb-6">Recent Submissions</h3>
                            <div className="relative border-l border-gray-200 ml-3 space-y-8">
                                {activities.length > 0 ? activities.map((act, idx) => (
                                    <div key={idx} className="ms-6 relative">
                                        <span className="absolute flex items-center justify-center w-6 h-6 bg-green-100 rounded-full -left-9 ring-4 ring-white">
                                            <CheckCircle className="w-3 h-3 text-green-600" />
                                        </span>
                                        <h3 className="flex items-center mb-1 text-sm font-semibold text-gray-900">Submission Received</h3>
                                        <time className="block mb-2 text-xs font-normal leading-none text-gray-400">{act.date.toLocaleTimeString()}</time>
                                        <p className="text-sm font-normal text-gray-500">{act.studentName} submitted {act.examTitle}.</p>
                                    </div>
                                )) : (
                                    <p className="text-sm text-center text-gray-400 py-4">No recent submissions found.</p>
                                )}
                            </div>
                        </div>
                    </div>

                </div>
            </div>
        </div>
    );
}
