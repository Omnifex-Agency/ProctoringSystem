'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { auth, db } from '@/lib/firebase';
import { doc, getDoc } from 'firebase/firestore';
import { onAuthStateChanged, updateProfile } from 'firebase/auth';
import Sidebar from '@/components/StudentSidebar'; // Default to student, but can be conditional or generic layout
import ProfSidebar from '@/components/ProfSidebar';
import AdminSidebar from '@/components/AdminSidebar';
import { User, Mail, Shield, Calendar, Loader2 } from 'lucide-react';

export default function ProfilePage() {
    const [user, setUser] = useState<any>(null);
    const [role, setRole] = useState<string>('');
    const [loading, setLoading] = useState(true);
    const router = useRouter();

    useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, async (u) => {
            if (!u) {
                router.push('/login');
                return;
            }

            // Get role from DB
            const userDoc = await getDoc(doc(db, 'users', u.uid));
            if (userDoc.exists()) {
                const data = userDoc.data();
                setRole(data.role);
                setUser({ ...u, ...data });
            } else {
                setUser(u);
            }
            setLoading(false);
        });
        return () => unsubscribe();
    }, [router]);

    if (loading) return <div className="h-screen flex items-center justify-center bg-gray-50"><Loader2 className="animate-spin w-10 h-10 text-blue-600" /></div>;

    const renderSidebar = () => {
        if (role === 'teacher') return <ProfSidebar />;
        if (role === 'admin') return <AdminSidebar />;
        return <Sidebar />;
    };

    return (
        <div className="bg-gray-50 min-h-screen font-sans text-gray-900">
            {renderSidebar()}
            <div className="p-4 sm:ml-64">
                <div className="p-4 mt-10 sm:mt-0">
                    <h1 className="text-3xl font-bold text-gray-900 mb-8">My Profile</h1>

                    <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-8 max-w-2xl">
                        <div className="flex items-center space-x-6 mb-8">
                            <div className="w-24 h-24 bg-gray-200 rounded-full flex items-center justify-center text-4xl font-bold text-gray-500 uppercase">
                                {user.displayName?.[0] || user.username?.[0] || user.email?.[0]}
                            </div>
                            <div>
                                <h2 className="text-2xl font-bold text-gray-900">{user.displayName || user.username}</h2>
                                <p className="text-gray-500">{user.email}</p>
                                <span className={`inline-block mt-2 px-3 py-1 text-xs font-semibold rounded-full uppercase tracking-wide ${role === 'admin' ? 'bg-purple-100 text-purple-700' :
                                        role === 'teacher' ? 'bg-blue-100 text-blue-700' :
                                            'bg-green-100 text-green-700'
                                    }`}>
                                    {role || 'User'}
                                </span>
                            </div>
                        </div>

                        <div className="space-y-6">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Full Name</label>
                                <div className="flex items-center p-3 bg-gray-50 border border-gray-200 rounded-lg">
                                    <User className="w-5 h-5 text-gray-400 mr-3" />
                                    <span className="text-gray-900">{user.displayName || user.username || 'Not set'}</span>
                                </div>
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Email Address</label>
                                <div className="flex items-center p-3 bg-gray-50 border border-gray-200 rounded-lg">
                                    <Mail className="w-5 h-5 text-gray-400 mr-3" />
                                    <span className="text-gray-900">{user.email}</span>
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Account Created</label>
                                    <div className="flex items-center p-3 bg-gray-50 border border-gray-200 rounded-lg">
                                        <Calendar className="w-5 h-5 text-gray-400 mr-3" />
                                        <span className="text-gray-900 text-sm">
                                            {user.metadata?.creationTime ? new Date(user.metadata.creationTime).toLocaleDateString() : 'Unknown'}
                                        </span>
                                    </div>
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Status</label>
                                    <div className="flex items-center p-3 bg-gray-50 border border-gray-200 rounded-lg">
                                        <Shield className="w-5 h-5 text-gray-400 mr-3" />
                                        <span className="text-gray-900 text-sm">Active</span>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div className="mt-8 pt-6 border-t border-gray-100 flex justify-end">
                            <button className="px-5 py-2.5 bg-gray-900 text-white font-medium rounded-lg hover:bg-black transition-colors text-sm">
                                Edit Profile
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
