'use client';

import Link from 'next/link';
import { Calendar, CheckCircle, BarChart2, Home, Check } from 'lucide-react';

export default function DashboardView({
    user,
    schedule,
    upcomingCount
}: {
    user: any,
    schedule: any[],
    upcomingCount: number
}) {
    // We keep client-side state minimal or for user-specific interactions
    // currently just rendering props

    // Placeholder stats
    const stats = {
        upcoming: upcomingCount,
        completed: 0,
        avgScore: 0
    };

    return (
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
                    <h1 className="text-3xl font-bold text-gray-900">Hello, {user?.displayName || 'Student'}</h1>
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
                    {/* ... Other cards can be dynamic later ... */}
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
                                const dateObj = new Date(ex.startDateTime);
                                const month = dateObj.toLocaleString('default', { month: 'short' });
                                const day = dateObj.getDate();
                                const time = dateObj.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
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
                </div>
            </div>
        </div>
    );
}
