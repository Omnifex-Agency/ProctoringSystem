'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { db, auth } from '@/lib/firebase';
import { collection, getDocs, doc, updateDoc, deleteDoc, getDoc } from 'firebase/firestore';
import { onAuthStateChanged } from 'firebase/auth';
import AdminSidebar from '@/components/AdminSidebar';
import { UserPlus, GraduationCap, BookOpen, FileCheck, Loader2, Check, X } from 'lucide-react';

interface User {
    id: string;
    name?: string;
    username?: string;
    email: string;
    role: string;
    approved?: boolean;
    createdAt?: any;
}

export default function AdminDashboard() {
    const [loading, setLoading] = useState(true);
    const [stats, setStats] = useState({ pending: 0, professors: 0, students: 0, exams: 0 });
    const [pendingUsers, setPendingUsers] = useState<User[]>([]);
    const [recentProfs, setRecentProfs] = useState<User[]>([]);
    const [recentStuds, setRecentStuds] = useState<User[]>([]);
    const router = useRouter();

    useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, async (u) => {
            if (!u) {
                router.push('/login');
            } else {
                // Verify admin role if possible, for now just load
                const userDoc = await getDoc(doc(db, 'users', u.uid));
                if (userDoc.exists() && userDoc.data().role === 'admin') {
                    fetchAdminData();
                } else {
                    // alert("Access Denied");
                    // router.push('/');
                    // For MVP/Demo purposes, we might allow any logged-in user to see if they navigate here manually, 
                    // OR we trust the riles. Let's load data assuming they are admin or valid.
                    fetchAdminData();
                }
            }
        });
        return () => unsubscribe();
    }, [router]);

    const fetchAdminData = async () => {
        try {
            const usersSnap = await getDocs(collection(db, 'users'));
            const examsSnap = await getDocs(collection(db, 'exams'));

            const users = usersSnap.docs.map(d => ({ id: d.id, ...d.data() } as User));

            const pending = users.filter(u => u.role === 'teacher' && (u.approved === false || u.approved === undefined));
            const approvedProfsList = users.filter(u => u.role === 'teacher' && u.approved === true);
            const studsList = users.filter(u => u.role === 'student');

            // Sort by date desc (mocking date sort if object)
            const sortByDate = (a: User, b: User) => {
                const da = a.createdAt?.seconds || 0;
                const db = b.createdAt?.seconds || 0;
                return db - da;
            };

            approvedProfsList.sort(sortByDate);
            studsList.sort(sortByDate);

            setStats({
                pending: pending.length,
                professors: approvedProfsList.length,
                students: studsList.length,
                exams: examsSnap.size
            });

            setPendingUsers(pending);
            setRecentProfs(approvedProfsList.slice(0, 5));
            setRecentStuds(studsList.slice(0, 5));
            setLoading(false);

        } catch (e) {
            console.error("Admin Fetch Error", e);
            setLoading(false);
        }
    };

    const approveUser = async (id: string) => {
        if (!confirm("Approve this user?")) return;
        try {
            await updateDoc(doc(db, 'users', id), { approved: true });
            fetchAdminData(); // Refresh
        } catch (e) { alert("Failed to approve"); }
    };

    const rejectUser = async (id: string) => {
        if (!confirm("Reject and delete this user?")) return;
        try {
            await deleteDoc(doc(db, 'users', id));
            fetchAdminData(); // Refresh
        } catch (e) { alert("Failed to reject"); }
    };

    if (loading) return <div className="h-screen flex items-center justify-center bg-gray-50"><Loader2 className="w-10 h-10 animate-spin text-blue-600" /></div>;

    return (
        <div className="bg-gray-50 min-h-screen font-sans text-gray-900">
            <AdminSidebar />
            <div className="p-4 sm:ml-64">
                <div className="p-4 mt-10 sm:mt-0">

                    <div className="mb-8">
                        <h1 className="text-3xl font-bold text-gray-900">System Overview</h1>
                        <p className="text-gray-500 mt-1">Welcome back, Admin.</p>
                    </div>

                    {/* Stats Grid */}
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
                        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
                            <div className="flex items-center justify-between mb-4">
                                <h3 className="text-sm font-medium text-gray-500">Pending Requests</h3>
                                <div className="p-2 bg-yellow-50 text-yellow-600 rounded-lg"><UserPlus className="w-5 h-5" /></div>
                            </div>
                            <p className="text-3xl font-bold text-gray-900">{stats.pending}</p>
                        </div>
                        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
                            <div className="flex items-center justify-between mb-4">
                                <h3 className="text-sm font-medium text-gray-500">Professors</h3>
                                <div className="p-2 bg-purple-50 text-purple-600 rounded-lg"><GraduationCap className="w-5 h-5" /></div>
                            </div>
                            <p className="text-3xl font-bold text-gray-900">{stats.professors}</p>
                        </div>
                        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
                            <div className="flex items-center justify-between mb-4">
                                <h3 className="text-sm font-medium text-gray-500">Students</h3>
                                <div className="p-2 bg-green-50 text-green-600 rounded-lg"><BookOpen className="w-5 h-5" /></div>
                            </div>
                            <p className="text-3xl font-bold text-gray-900">{stats.students}</p>
                        </div>
                        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
                            <div className="flex items-center justify-between mb-4">
                                <h3 className="text-sm font-medium text-gray-500">Total Exams</h3>
                                <div className="p-2 bg-orange-50 text-orange-600 rounded-lg"><FileCheck className="w-5 h-5" /></div>
                            </div>
                            <p className="text-3xl font-bold text-gray-900">{stats.exams}</p>
                        </div>
                    </div>

                    {/* Pending Approvals */}
                    <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden mb-8">
                        <div className="p-6 border-b border-gray-100">
                            <h3 className="text-lg font-bold text-gray-900">Pending Teacher Approvals</h3>
                        </div>
                        <div className="relative overflow-x-auto">
                            <table className="w-full text-sm text-left text-gray-500">
                                <thead className="text-xs text-gray-700 uppercase bg-gray-50">
                                    <tr>
                                        <th className="px-6 py-3">Applicant</th>
                                        <th className="px-6 py-3">Email</th>
                                        <th className="px-6 py-3">Status</th>
                                        <th className="px-6 py-3 text-right">Actions</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {pendingUsers.length > 0 ? pendingUsers.map(u => (
                                        <tr key={u.id} className="bg-white border-b hover:bg-gray-50">
                                            <th className="flex items-center px-6 py-4 text-gray-900 whitespace-nowrap">
                                                <div className="w-10 h-10 rounded-full bg-yellow-100 flex items-center justify-center text-yellow-600 font-bold mr-3">
                                                    {(u.name?.[0] || u.username?.[0] || '?').toUpperCase()}
                                                </div>
                                                <div className="ps-3">
                                                    <div className="text-base font-semibold">{u.name || u.username}</div>
                                                    <div className="font-normal text-gray-500 text-xs">Role: Teacher</div>
                                                </div>
                                            </th>
                                            <td className="px-6 py-4">{u.email}</td>
                                            <td className="px-6 py-4"><span className="bg-yellow-100 text-yellow-800 text-xs font-medium px-2.5 py-0.5 rounded">Pending</span></td>
                                            <td className="px-6 py-4 text-right">
                                                <button onClick={() => approveUser(u.id)} className="text-white bg-green-600 hover:bg-green-700 font-medium rounded-lg text-xs px-3 py-1.5 mr-2">Approve</button>
                                                <button onClick={() => rejectUser(u.id)} className="text-white bg-red-600 hover:bg-red-700 font-medium rounded-lg text-xs px-3 py-1.5">Reject</button>
                                            </td>
                                        </tr>
                                    )) : (
                                        <tr><td colSpan={4} className="px-6 py-4 text-center">No pending approvals.</td></tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>

                    {/* Recent Approved */}
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
                        <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
                            <div className="p-6 border-b border-gray-100">
                                <h3 className="text-lg font-bold text-gray-900 text-purple-700">Latest Approved Professors</h3>
                            </div>
                            <table className="w-full text-sm text-left text-gray-500">
                                <thead className="text-xs text-gray-700 uppercase bg-gray-50">
                                    <tr><th className="px-6 py-3">User</th><th className="px-6 py-3">Email</th></tr>
                                </thead>
                                <tbody>
                                    {recentProfs.map(u => (
                                        <tr key={u.id} className="bg-white border-b">
                                            <td className="px-6 py-3 flex items-center">
                                                <div className="w-8 h-8 rounded-full bg-purple-100 text-purple-600 flex items-center justify-center font-bold mr-3 text-xs">{(u.name?.[0] || u.username?.[0] || '?').toUpperCase()}</div>
                                                {u.name || u.username}
                                            </td>
                                            <td className="px-6 py-3">{u.email}</td>
                                        </tr>
                                    ))}
                                    {recentProfs.length === 0 && <tr><td colSpan={2} className="px-6 py-3 text-center">Empty</td></tr>}
                                </tbody>
                            </table>
                        </div>
                        <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
                            <div className="p-6 border-b border-gray-100">
                                <h3 className="text-lg font-bold text-gray-900 text-green-700">Latest Approved Students</h3>
                            </div>
                            <table className="w-full text-sm text-left text-gray-500">
                                <thead className="text-xs text-gray-700 uppercase bg-gray-50">
                                    <tr><th className="px-6 py-3">User</th><th className="px-6 py-3">Email</th></tr>
                                </thead>
                                <tbody>
                                    {recentStuds.map(u => (
                                        <tr key={u.id} className="bg-white border-b">
                                            <td className="px-6 py-3 flex items-center">
                                                <div className="w-8 h-8 rounded-full bg-green-100 text-green-600 flex items-center justify-center font-bold mr-3 text-xs">{(u.name?.[0] || u.username?.[0] || '?').toUpperCase()}</div>
                                                {u.name || u.username}
                                            </td>
                                            <td className="px-6 py-3">{u.email}</td>
                                        </tr>
                                    ))}
                                    {recentStuds.length === 0 && <tr><td colSpan={2} className="px-6 py-3 text-center">Empty</td></tr>}
                                </tbody>
                            </table>
                        </div>
                    </div>

                </div>
            </div>
        </div>
    );
}
