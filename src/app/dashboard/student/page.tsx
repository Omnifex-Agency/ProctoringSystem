'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { db, auth } from '@/lib/firebase'; // Client SDK
import { collection, getDocs, query, where, orderBy } from 'firebase/firestore';
import { onAuthStateChanged } from 'firebase/auth';
import StudentSidebar from '@/components/StudentSidebar';
import DashboardView from '@/components/student/DashboardView';
import { Loader2 } from 'lucide-react';

export default function StudentDashboardPage() {
    const router = useRouter();
    const [loading, setLoading] = useState(true);
    const [schedule, setSchedule] = useState<any[]>([]);
    const [upcomingCount, setUpcomingCount] = useState(0);
    const [user, setUser] = useState<any>(null);

    useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, async (authUser) => {
            if (!authUser) {
                router.push('/login');
            } else {
                setUser(authUser);
                fetchDashboardData();
            }
        });
        return () => unsubscribe();
    }, [router]);

    const fetchDashboardData = async () => {
        try {
            const now = new Date();
            const examsRef = collection(db, 'exams');
            // Using query to filter active if possible, but keeping logic consistent with previous server version
            // Fetch all and filter in memory for now to match logic exactly
            const snapshot = await getDocs(examsRef);

            const upcoming: any[] = [];

            snapshot.forEach(doc => {
                const data = doc.data();
                if (data.startDateTime) {
                    const start = new Date(data.startDateTime);
                    if (start > now) {
                        upcoming.push({
                            id: doc.id,
                            testName: data.testName,
                            startDateTime: data.startDateTime,
                            _dateObj: start
                        });
                    }
                }
            });

            // Sort
            upcoming.sort((a, b) => a._dateObj.getTime() - b._dateObj.getTime());

            // Clean
            const serializableSchedule = upcoming.map(({ _dateObj, ...rest }) => rest).slice(0, 3);

            setSchedule(serializableSchedule);
            setUpcomingCount(upcoming.length);
        } catch (error) {
            console.error("Dashboard Fetch Error", error);
        } finally {
            setLoading(false);
        }
    };

    if (loading) return <div className="h-screen flex items-center justify-center bg-gray-50"><Loader2 className="animate-spin w-10 h-10 text-blue-600" /></div>;

    return (
        <div className="bg-gray-50 min-h-screen font-sans text-gray-900">
            <StudentSidebar />
            <DashboardView
                user={user || { displayName: 'Student' }}
                schedule={schedule}
                upcomingCount={upcomingCount}
            />
        </div>
    );
}
