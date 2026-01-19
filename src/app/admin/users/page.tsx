'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { db, auth } from '@/lib/firebase';
import { collection, getDocs, orderBy, query } from 'firebase/firestore';
import { onAuthStateChanged } from 'firebase/auth';
import AdminSidebar from "@/components/AdminSidebar";
import UsersTable from "@/components/admin/UsersTable";
import { Loader2 } from 'lucide-react';

export default function AdminUsersPage() {
    const [users, setUsers] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const router = useRouter();

    useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, async (user) => {
            // Very basic admin check
            // Note: In a real app, you'd check custom claims or a user role in DB.
            // For MVP/Demo with client-side only, we trust the login for now or check email domain.
            if (!user) {
                router.push('/login');
            } else {
                fetchUsers();
            }
        });
        return () => unsubscribe();
    }, [router]);

    const fetchUsers = async () => {
        try {
            const q = query(collection(db, 'users'), orderBy('createdAt', 'desc'));
            const snapshot = await getDocs(q);
            const userList = snapshot.docs.map(doc => {
                const d = doc.data();
                return {
                    id: doc.id,
                    ...d,
                    createdAt: d.createdAt?.toDate?.()?.toISOString() || d.createdAt || new Date().toISOString()
                };
            });
            setUsers(userList);
        } catch (error) {
            console.error("Error users", error);
        } finally {
            setLoading(false);
        }
    };

    if (loading) return <div className="h-screen flex items-center justify-center bg-gray-50"><Loader2 className="animate-spin w-10 h-10 text-blue-600" /></div>;

    return (
        <div className="bg-gray-50 min-h-screen font-sans text-gray-900">
            <AdminSidebar />
            <div className="p-4 sm:ml-64">
                <div className="p-4 mt-10 sm:mt-0">
                    <div className="mb-6">
                        <h1 className="text-3xl font-bold text-gray-900">User Management</h1>
                        <p className="text-gray-500 mt-1">Manage student and professor accounts.</p>
                    </div>

                    <UsersTable initialUsers={users} />
                </div>
            </div>
        </div>
    );
}
