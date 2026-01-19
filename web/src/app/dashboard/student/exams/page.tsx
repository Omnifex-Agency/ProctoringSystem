'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { db, auth } from '@/lib/firebase';
import { collection, getDocs, doc, getDoc } from 'firebase/firestore';
import { onAuthStateChanged } from 'firebase/auth';
import StudentSidebar from '@/components/StudentSidebar';
import { Search, Calendar, Clock, ChevronRight, Loader2 } from 'lucide-react';
import { useRouter } from 'next/navigation';

interface Exam {
    id: string;
    testName: string;
    startDateTime: string;
    duration: string;
    dateObj: Date;
    status: 'upcoming' | 'past';
}

export default function ExamsPage() {
    const [loading, setLoading] = useState(true);
    const [exams, setExams] = useState<Exam[]>([]);
    const [filteredExams, setFilteredExams] = useState<Exam[]>([]);
    const [filter, setFilter] = useState<'all' | 'upcoming' | 'past'>('all');
    const [searchQuery, setSearchQuery] = useState('');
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
            const querySnapshot = await getDocs(collection(db, 'exams'));
            const now = new Date();
            const examsList: Exam[] = [];

            querySnapshot.forEach((doc) => {
                const data = doc.data();
                if (data.startDateTime) {
                    const dateObj = new Date(data.startDateTime);
                    examsList.push({
                        id: doc.id,
                        testName: data.testName || 'Untitled Exam',
                        startDateTime: data.startDateTime,
                        duration: data.duration || '60',
                        dateObj: dateObj,
                        status: dateObj > now ? 'upcoming' : 'past'
                    });
                }
            });

            // Sort by Date (newest first for past, soonest first for upcoming)
            examsList.sort((a, b) => a.dateObj.getTime() - b.dateObj.getTime());

            setExams(examsList);
            setFilteredExams(examsList);
            setLoading(false);
        } catch (error) {
            console.error("Error fetching exams:", error);
            setLoading(false);
        }
    };

    useEffect(() => {
        let result = exams;

        // Apply Status Filter
        if (filter !== 'all') {
            result = result.filter(e => e.status === filter);
        }

        // Apply Search
        if (searchQuery) {
            const query = searchQuery.toLowerCase();
            result = result.filter(e => e.testName.toLowerCase().includes(query));
        }

        setFilteredExams(result);
    }, [filter, searchQuery, exams]);

    if (loading) {
        return <div className="h-screen flex items-center justify-center bg-gray-50"><Loader2 className="w-10 h-10 animate-spin text-blue-600" /></div>;
    }

    return (
        <div className="bg-gray-50 min-h-screen font-sans text-gray-900">
            <StudentSidebar />
            <div className="p-4 sm:ml-64">
                <div className="p-4 mt-10 sm:mt-0">

                    {/* Header */}
                    <div className="flex flex-col md:flex-row md:items-center md:justify-between mb-8 gap-4">
                        <div>
                            <h1 className="text-3xl font-bold text-gray-900">My Exams</h1>
                            <p className="text-gray-500 mt-1">View and manage all your scheduled assessments.</p>
                        </div>
                    </div>

                    {/* Filters & Search */}
                    <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm mb-6 flex flex-col md:flex-row gap-4 justify-between items-center">
                        <div className="flex space-x-2">
                            {['all', 'upcoming', 'past'].map((f) => (
                                <button
                                    key={f}
                                    onClick={() => setFilter(f as any)}
                                    className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${filter === f
                                            ? 'bg-black text-white'
                                            : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                                        }`}
                                >
                                    {f.charAt(0).toUpperCase() + f.slice(1)}
                                </button>
                            ))}
                        </div>
                        <div className="relative w-full md:w-64">
                            <div className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none">
                                <Search className="w-4 h-4 text-gray-400" />
                            </div>
                            <input
                                type="text"
                                className="bg-gray-50 border border-gray-300 text-gray-900 text-sm rounded-lg focus:ring-blue-500 focus:border-blue-500 block w-full pl-10 p-2.5"
                                placeholder="Search exams..."
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                            />
                        </div>
                    </div>

                    {/* Exams Grid */}
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {filteredExams.length > 0 ? filteredExams.map((exam) => (
                            <div key={exam.id} className="bg-white rounded-xl border border-gray-200 shadow-sm hover:shadow-md transition-shadow overflow-hidden group">
                                <div className="p-6">
                                    <div className="flex justify-between items-start mb-4">
                                        <div className={`px-3 py-1 rounded-full text-xs font-semibold uppercase tracking-wide ${exam.status === 'upcoming' ? 'bg-blue-100 text-blue-700' : 'bg-gray-100 text-gray-600'
                                            }`}>
                                            {exam.status}
                                        </div>
                                        <div className="text-gray-400 group-hover:text-blue-600 transition-colors">
                                            <Calendar className="w-5 h-5" />
                                        </div>
                                    </div>

                                    <h3 className="text-xl font-bold text-gray-900 mb-2 line-clamp-2">{exam.testName}</h3>

                                    <div className="space-y-2 mt-4">
                                        <div className="flex items-center text-sm text-gray-500">
                                            <Calendar className="w-4 h-4 mr-2" />
                                            {exam.dateObj.toLocaleDateString(undefined, { weekday: 'short', year: 'numeric', month: 'short', day: 'numeric' })}
                                        </div>
                                        <div className="flex items-center text-sm text-gray-500">
                                            <Clock className="w-4 h-4 mr-2" />
                                            {exam.dateObj.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} • {exam.duration} mins
                                        </div>
                                    </div>
                                </div>
                                <div className="bg-gray-50 px-6 py-4 border-t border-gray-100">
                                    <Link
                                        href={`/dashboard/student/exam/${exam.id}`}
                                        className="flex items-center justify-center w-full text-white bg-black hover:bg-gray-800 font-medium rounded-lg text-sm px-5 py-2.5 text-center transition-all"
                                    >
                                        {exam.status === 'upcoming' ? 'Start Exam' : 'View Details'} <ChevronRight className="w-4 h-4 ml-2" />
                                    </Link>
                                </div>
                            </div>
                        )) : (
                            <div className="col-span-full flex flex-col items-center justify-center py-12 text-gray-500 bg-white rounded-xl border border-gray-200 border-dashed">
                                <Calendar className="w-12 h-12 mb-4 text-gray-300" />
                                <p className="text-lg font-medium">No exams found</p>
                                <p className="text-sm">Try adjusting your filters or search query.</p>
                            </div>
                        )}
                    </div>

                </div>
            </div>
        </div>
    );
}
