'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { ShieldAlert, LayoutDashboard, Users, FileText, MessageSquare, LogOut, Loader2 } from 'lucide-react';
import { auth } from '@/lib/firebase';
import { signOut } from 'firebase/auth';
import { useState } from 'react';

export default function AdminSidebar() {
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
        <aside className="fixed top-0 left-0 z-40 w-64 h-screen transition-transform -translate-x-full sm:translate-x-0 bg-white border-r border-gray-200">
            <div className="h-full px-3 py-4 overflow-y-auto flex flex-col">
                <Link href="/admin" className="flex items-center ps-2.5 mb-8 mt-2">
                    <div className="bg-gray-900 text-white p-1.5 rounded-lg mr-3">
                        <ShieldAlert className="w-6 h-6" />
                    </div>
                    <span className="self-center text-xl font-bold whitespace-nowrap text-gray-900">Admin Panel</span>
                </Link>

                <ul className="space-y-2 font-medium flex-1">
                    <li>
                        <Link href="/admin" className={`flex items-center p-2 rounded-lg group ${isActive('/admin') ? 'bg-blue-600 text-white shadow-md' : 'text-gray-900 hover:bg-gray-100'}`}>
                            <LayoutDashboard className={`w-5 h-5 transition duration-75 ${isActive('/admin') ? 'text-white' : 'text-gray-500 group-hover:text-gray-900'}`} />
                            <span className="ms-3">Dashboard</span>
                        </Link>
                    </li>
                    <li>
                        <Link href="/admin/users" className={`flex items-center p-2 rounded-lg group ${isActive('/admin/users') ? 'bg-blue-600 text-white shadow-md' : 'text-gray-900 hover:bg-gray-100'}`}>
                            <Users className={`w-5 h-5 transition duration-75 ${isActive('/admin/users') ? 'text-white' : 'text-gray-500 group-hover:text-gray-900'}`} />
                            <span className="ms-3">Manage Users</span>
                        </Link>
                    </li>
                    <li>
                        <Link href="/admin/exams" className={`flex items-center p-2 rounded-lg group ${isActive('/admin/exams') ? 'bg-blue-600 text-white shadow-md' : 'text-gray-900 hover:bg-gray-100'}`}>
                            <FileText className={`w-5 h-5 transition duration-75 ${isActive('/admin/exams') ? 'text-white' : 'text-gray-500 group-hover:text-gray-900'}`} />
                            <span className="ms-3">Manage Exams</span>
                        </Link>
                    </li>
                    <li>
                        <Link href="/admin/feedback" className={`flex items-center p-2 rounded-lg group ${isActive('/admin/feedback') ? 'bg-blue-600 text-white shadow-md' : 'text-gray-900 hover:bg-gray-100'}`}>
                            <MessageSquare className={`w-5 h-5 transition duration-75 ${isActive('/admin/feedback') ? 'text-white' : 'text-gray-500 group-hover:text-gray-900'}`} />
                            <span className="ms-3">Feedbacks</span>
                        </Link>
                    </li>
                </ul>

                <div className="pt-4 mt-4 space-y-2 border-t border-gray-200">
                    <button onClick={handleLogout} className="flex w-full items-center p-2 text-gray-900 rounded-lg hover:bg-gray-100 group">
                        {isLoggingOut ? <Loader2 className="w-5 h-5 animate-spin text-gray-500" /> : <LogOut className="w-5 h-5 text-gray-500 transition duration-75 group-hover:text-gray-900" />}
                        <span className="ms-3">Sign Out</span>
                    </button>
                </div>
            </div>
        </aside>
    );
}
