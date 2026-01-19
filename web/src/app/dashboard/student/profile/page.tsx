'use client';

import { useState, useEffect } from 'react';
import StudentSidebar from '@/components/StudentSidebar';
import { User, Mail, Shield, BookOpen, Calendar } from 'lucide-react';
import { auth, db } from '@/lib/firebase';
import { onAuthStateChanged } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { useRouter } from 'next/navigation';

export default function ProfilePage() {
    const [user, setUser] = useState<any>(null);
    const [loading, setLoading] = useState(true);
    const router = useRouter();

    useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
            if (!currentUser) {
                router.push('/login');
                return;
            }

            try {
                const userDoc = await getDoc(doc(db, 'users', currentUser.uid));
                if (userDoc.exists()) {
                    setUser({ ...currentUser, ...userDoc.data() });
                } else {
                    setUser(currentUser);
                }
            } catch (error) {
                console.error("Error fetching profile:", error);
            } finally {
                setLoading(false);
            }
        });
        return () => unsubscribe();
    }, [router]);

    if (loading) return null;

    return (
        <div className="bg-gray-50 min-h-screen font-sans text-gray-900">
            <StudentSidebar />
            <div className="p-4 sm:ml-64">
                <div className="p-4 mt-10 sm:mt-0">

                    <h1 className="text-3xl font-bold text-gray-900 mb-8">My Profile</h1>

                    <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
                        {/* Banner */}
                        <div className="h-32 bg-gray-900 w-full"></div>

                        <div className="px-8 pb-8">
                            <div className="relative flex justify-between items-end -mt-12 mb-6">
                                <div className="p-1.5 bg-white rounded-2xl">
                                    <div className="w-24 h-24 bg-gray-200 rounded-xl flex items-center justify-center text-gray-500 text-2xl font-bold border border-gray-100">
                                        {user?.displayName ? user.displayName.charAt(0).toUpperCase() : <User />}
                                    </div>
                                </div>
                                <div className="mb-2">
                                    <span className="bg-blue-100 text-blue-800 text-xs font-semibold px-3 py-1 rounded-full uppercase tracking-wide">
                                        {user?.role || 'Student'}
                                    </span>
                                </div>
                            </div>

                            <div className="space-y-1 mb-8">
                                <h2 className="text-2xl font-bold text-gray-900">{user?.name || user?.displayName || 'Student User'}</h2>
                                <p className="text-gray-500">{user?.email}</p>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 border-t border-gray-100 pt-8">
                                <div className="space-y-4">
                                    <h3 className="text-sm font-bold text-gray-900 uppercase tracking-wider mb-4">Account Details</h3>

                                    <div className="flex items-center p-4 bg-gray-50 rounded-lg">
                                        <div className="p-2 bg-white rounded-md shadow-sm mr-4">
                                            <Mail className="w-5 h-5 text-gray-500" />
                                        </div>
                                        <div>
                                            <p className="text-xs text-gray-400 font-medium">Email Address</p>
                                            <p className="text-sm font-semibold text-gray-900">{user?.email}</p>
                                        </div>
                                    </div>

                                    <div className="flex items-center p-4 bg-gray-50 rounded-lg">
                                        <div className="p-2 bg-white rounded-md shadow-sm mr-4">
                                            <Shield className="w-5 h-5 text-gray-500" />
                                        </div>
                                        <div>
                                            <p className="text-xs text-gray-400 font-medium">User Role</p>
                                            <p className="text-sm font-semibold text-gray-900 capitalize">{user?.role || 'Student'}</p>
                                        </div>
                                    </div>
                                </div>

                                <div className="space-y-4">
                                    <h3 className="text-sm font-bold text-gray-900 uppercase tracking-wider mb-4">Academic Stats</h3>

                                    <div className="flex items-center p-4 bg-gray-50 rounded-lg">
                                        <div className="p-2 bg-white rounded-md shadow-sm mr-4">
                                            <Calendar className="w-5 h-5 text-gray-500" />
                                        </div>
                                        <div>
                                            <p className="text-xs text-gray-400 font-medium">Joined Date</p>
                                            <p className="text-sm font-semibold text-gray-900">
                                                {user?.createdAt ? new Date(user.createdAt.seconds * 1000).toLocaleDateString() : 'N/A'}
                                            </p>
                                        </div>
                                    </div>
                                </div>
                            </div>

                        </div>
                    </div>

                </div>
            </div>
        </div>
    );
}
