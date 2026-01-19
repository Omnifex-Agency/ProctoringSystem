'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { db, auth } from '@/lib/firebase';
import { collection, getDocs, doc, getDoc, query, where } from 'firebase/firestore';
import { onAuthStateChanged } from 'firebase/auth';
import StudentSidebar from '@/components/StudentSidebar';
import { Calendar, CheckCircle, BarChart2, Loader2, Home, ChevronRight, Check } from 'lucide-react';

interface Exam {
    id: string;
    testName: string;
    startDateTime: string;
    dateObj: Date;
}

interface Activity {
    title: string;
    date: Date;
    score: string;
}

export default function StudentDashboard() {
    const [loading, setLoading] = useState(true);
    const [user, setUser] = useState<any>(null);
    const [stats, setStats] = useState({ upcoming: 0, completed: 0, avgScore: 0 });
    const [schedule, setSchedule] = useState<Exam[]>([]);
    const [activities, setActivities] = useState<Activity[]>([]);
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

            let upcomingCount = 0;
            let completedCount = 0;
            let totalScore = 0;
            let scoreCount = 0;
            const upcomingExams: Exam[] = [];
            const recentActivities: Activity[] = [];

            // 1. Process Exams for Schedule
            examsSnap.docs.forEach(doc => {
                const data = doc.data();
                if (data.startDateTime) {
                    const start = new Date(data.startDateTime);
                    if (start > now) {
                        upcomingCount++;
                        upcomingExams.push({ id: doc.id, testName: data.testName, startDateTime: data.startDateTime, dateObj: start });
                    }
                }
            });
            upcomingExams.sort((a, b) => a.dateObj.getTime() - b.dateObj.getTime());

            // 2. Process Submissions for Stats/Activity
            // This part iterates all exams. Optimally should be a CollectionGroup query
            // but sticking to logic similar to legacy for now.
            for (const examDoc of examsSnap.docs) {
                try {
                    const subRef = collection(db, `exams/${examDoc.id}/submissions`);
                    const q = query(subRef, where('studentEmail', '==', currentUser.email));
                    const subSnap = await getDocs(q);

                    subSnap.forEach(sub => {
                        completedCount++;
                        const sData = sub.data();
                        if (sData.totalScore !== undefined) {
                            totalScore += Number(sData.totalScore);
                            scoreCount++;
                        }
                        recentActivities.push({
                            title: `Completed ${sData.examTitle || 'Exam'}`,
                            date: new Date(sData.submittedAt),
                            score: sData.totalScore
                        });
                    });
                } catch (e) { console.warn(e) }
            }

            recentActivities.sort((a, b) => b.date.getTime() - a.date.getTime());

            setStats({
                upcoming: upcomingCount,
                completed: completedCount,
                avgScore: scoreCount > 0 ? Number((totalScore / scoreCount).toFixed(1)) : 0
            });
            setSchedule(upcomingExams.slice(0, 3));
            setActivities(recentActivities.slice(0, 3));
            setLoading(false);

        } catch (error) {
            console.error("Dashboard Error:", error);
            setLoading(false);
        }
    };

    if (loading) {
        return <div className="h-screen flex items-center justify-center bg-gray-50"><Loader2 className="w-10 h-10 animate-spin text-blue-600" /></div>;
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
                                <li className="flex items-center hover:text-blue-600"><Home className="w-4 h-4 me-2" /> Home</li>
                                <li><span className="mx-2">/</span></li>
                                <li>Dashboard</li>
                            </ol>
                        </nav>
                        <h1 className="text-3xl font-bold text-gray-900">Hello, {user?.name || user?.displayName || 'Student'}</h1>
                        <p className="text-gray-500 mt-1">Work hard till you succeed.</p>
                    </div>

                    {/* Stats Cards */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
                        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 flex items-start space-x-4">
                            <div className="p-3 rounded-lg bg-blue-50 text-blue-600"><Calendar className="w-8 h-8" /></div>
                            <div>
                                <h3 className="text-lg font-semibold text-gray-900">Upcoming Exams</h3>
                                <p className="text-3xl font-bold text-gray-900 mt-2">{stats.upcoming}</p>
                                <p className="text-sm text-gray-500">Scheduled</p>
                            </div>
                        </div>
                        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 flex items-start space-x-4">
                            <div className="p-3 rounded-lg bg-green-50 text-green-600"><CheckCircle className="w-8 h-8" /></div>
                            <div>
                                <h3 className="text-lg font-semibold text-gray-900">Completed</h3>
                                <p className="text-3xl font-bold text-gray-900 mt-2">{stats.completed}</p>
                                <p className="text-sm text-gray-500">Exams taken</p>
                            </div>
                        </div>
                        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 flex items-start space-x-4">
                            <div className="p-3 rounded-lg bg-purple-50 text-purple-600"><BarChart2 className="w-8 h-8" /></div>
                            <div>
                                <h3 className="text-lg font-semibold text-gray-900">Average Score</h3>
                                <p className="text-3xl font-bold text-gray-900 mt-2">{stats.avgScore}</p>
                                <p className="text-sm text-gray-500">All subjects</p>
                            </div>
                        </div>
                    </div>

                    {/* Main Content Grid */}
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-8">
                        {/* Schedule */}
                        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
                            <div className="flex items-center justify-between mb-4">
                                <h3 className="text-lg font-bold text-gray-900">Upcoming Schedule</h3>
                                <Link href="/dashboard/student/exams" className="text-sm font-medium text-blue-600 hover:text-blue-500">View all</Link>
                            </div>
                            <div className="space-y-4">
                                {schedule.length > 0 ? schedule.map(ex => {
                                    const month = ex.dateObj.toLocaleString('default', { month: 'short' });
                                    const day = ex.dateObj.getDate();
                                    const time = ex.dateObj.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
                                    return (
                                        <div key={ex.id} className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                                            <div className="flex items-center space-x-3">
                                                <div className="bg-white p-2 rounded border border-gray-200 min-w-[60px] text-center">
                                                    <span className="block text-xs font-bold text-gray-500 uppercase">{month}</span>
                                                    <span className="block text-lg font-bold text-gray-900">{day}</span>
                                                </div>
                                                <div>
                                                    <p className="font-medium text-gray-900 truncate max-w-[150px]">{ex.testName}</p>
                                                    <p className="text-sm text-gray-500">{time}</p>
                                                </div>
                                            </div>
                                            <Link href={`/dashboard/student/exam/${ex.id}`} className="px-3 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800 hover:bg-blue-200">Start</Link>
                                        </div>
                                    )
                                }) : <p className="text-sm text-center text-gray-400 py-4">No upcoming exams.</p>}
                            </div>
                        </div>

                        {/* Activity */}
                        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
                            <h3 className="text-lg font-bold text-gray-900 mb-6">Recent Activity</h3>
                            <div className="relative border-l border-gray-200 ml-3 space-y-8">
                                {activities.length > 0 ? activities.map((act, i) => (
                                    <div key={i} className="ms-6 relative">
                                        <span className="absolute flex items-center justify-center w-6 h-6 bg-blue-100 rounded-full -left-9 ring-4 ring-white">
                                            <Check className="w-3 h-3 text-blue-600" />
                                        </span>
                                        <h3 className="flex items-center mb-1 text-base font-semibold text-gray-900">{act.title}</h3>
                                        <time className="block mb-2 text-sm font-normal text-gray-400">{act.date.toLocaleDateString()}</time>
                                        <p className="text-sm font-normal text-gray-500">Score: {act.score}</p>
                                    </div>
                                )) : <p className="text-sm text-center text-gray-400 py-4">No recent activity.</p>}
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
