'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { ShieldCheck, LayoutDashboard, FileText, Award, AlertTriangle, User, LogOut, Loader2 } from 'lucide-react';
import { auth } from '@/lib/firebase';
import { signOut } from 'firebase/auth';
import { useState } from 'react';

export default function StudentSidebar() {
    const pathname = usePathname();
    const router = useRouter();
    const [isLoggingOut, setIsLoggingOut] = useState(false);

    const handleLogout = async () => {
        setIsLoggingOut(true);
        await signOut(auth);
        router.push('/login');
    };

    const isActive = (path: string) => pathname === path || pathname.startsWith(path + '/');

    return (
        <>
            <aside className="fixed top-0 left-0 z-40 w-64 h-screen transition-transform -translate-x-full sm:translate-x-0 bg-white border-r border-gray-200">
                <div className="h-full px-3 py-4 overflow-y-auto flex flex-col">
                    <Link href="/dashboard/student" className="flex items-center ps-2.5 mb-8 mt-2">
                        <div className="bg-gray-900 text-white p-1.5 rounded-lg mr-3">
                            <ShieldCheck className="w-6 h-6" />
                        </div>
                        <span className="self-center text-xl font-bold whitespace-nowrap text-gray-900">Proctor</span>
                    </Link>

                    <ul className="space-y-2 font-medium flex-1">
                        <li>
                            <Link href="/dashboard/student" className={`flex items-center p-2 rounded-lg group ${isActive('/dashboard/student') && pathname === '/dashboard/student' ? 'bg-gray-100 text-gray-900' : 'text-gray-900 hover:bg-gray-100'}`}>
                                <LayoutDashboard className="w-5 h-5 text-gray-500 transition duration-75 group-hover:text-gray-900" />
                                <span className="ms-3">Dashboard</span>
                            </Link>
                        </li>
                        <li>
                            <Link href="/dashboard/student/exams" className={`flex items-center p-2 rounded-lg group ${isActive('/dashboard/student/exam') || isActive('/dashboard/student/exams') ? 'bg-gray-100 text-gray-900' : 'text-gray-900 hover:bg-gray-100'}`}>
                                <FileText className="w-5 h-5 text-gray-500 transition duration-75 group-hover:text-gray-900" />
                                <span className="ms-3">My Exams</span>
                            </Link>
                        </li>
                        <li>
                            <Link href="/dashboard/student/results" className={`flex items-center p-2 rounded-lg group ${isActive('/dashboard/student/results') ? 'bg-gray-100 text-gray-900' : 'text-gray-900 hover:bg-gray-100'}`}>
                                <Award className="w-5 h-5 text-gray-500 transition duration-75 group-hover:text-gray-900" />
                                <span className="ms-3">Results</span>
                            </Link>
                        </li>
                        <li>
                            <Link href="/dashboard/student/violations" className={`flex items-center p-2 rounded-lg group ${isActive('/dashboard/student/violations') ? 'bg-gray-100 text-gray-900' : 'text-gray-900 hover:bg-gray-100'}`}>
                                <AlertTriangle className="w-5 h-5 text-gray-500 transition duration-75 group-hover:text-gray-900" />
                                <span className="ms-3">Violations</span>
                            </Link>
                        </li>
                    </ul>

                    <div className="pt-4 mt-4 space-y-2 border-t border-gray-200">
                        <Link href="/dashboard/student/profile" className={`flex items-center p-2 rounded-lg group ${isActive('/dashboard/student/profile') ? 'bg-gray-100 text-gray-900' : 'text-gray-900 hover:bg-gray-100'}`}>
                            <User className="w-5 h-5 text-gray-500 transition duration-75 group-hover:text-gray-900" />
                            <span className="ms-3">Profile</span>
                        </Link>
                        <button onClick={handleLogout} className="flex w-full items-center p-2 text-gray-900 rounded-lg hover:bg-gray-100 group">
                            {isLoggingOut ? <Loader2 className="w-5 h-5 animate-spin text-gray-500" /> : <LogOut className="w-5 h-5 text-gray-500 transition duration-75 group-hover:text-gray-900" />}
                            <span className="ms-3">Sign Out</span>
                        </button>
                    </div>
                </div>
            </aside>
        </>
    );
}
