'use client';

import { useState } from 'react';
import { User as UserIcon, Users, Check, X, Shield, Clock } from 'lucide-react';
import { useRouter } from 'next/navigation';

export default function UsersTable({ initialUsers }: { initialUsers: any[] }) {
    const [users, setUsers] = useState(initialUsers);
    const router = useRouter();

    const toggleApproval = async (userId: string, currentStatus: boolean) => {
        // Optimistic Update
        setUsers(prev => prev.map(u => u.id === userId ? { ...u, approved: !currentStatus } : u));

        try {
            // Call API or Server Action here
            // For now, assume success or refresh
            // await fetch('/api/admin/user-action', { ... }) 
            // Mocking for now as we don't have the action set up
            alert("Action would be sent to server (Pending Implementation)");
            router.refresh();
        } catch (e) {
            // Revert
            setUsers(initialUsers);
            alert("Failed to update status");
        }
    };

    return (
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
            <div className="p-6 border-b border-gray-100 flex justify-between items-center">
                <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
                    <Users className="w-5 h-5 text-blue-600" /> User Management
                </h2>
                <span className="text-sm text-gray-500">{users.length} Total Users</span>
            </div>
            <div className="overflow-x-auto">
                <table className="w-full text-sm text-left text-gray-500">
                    <thead className="text-xs text-gray-700 uppercase bg-gray-50">
                        <tr>
                            <th className="px-6 py-3">Name / Email</th>
                            <th className="px-6 py-3">Role</th>
                            <th className="px-6 py-3">Status</th>
                            <th className="px-6 py-3">Joined</th>
                            <th className="px-6 py-3 text-right">Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        {users.map((user) => (
                            <tr key={user.id} className="bg-white border-b hover:bg-gray-50">
                                <td className="px-6 py-4">
                                    <div className="font-medium text-gray-900">{user.username || 'No Name'}</div>
                                    <div className="text-xs text-gray-500">{user.email}</div>
                                </td>
                                <td className="px-6 py-4 capitalize">
                                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${user.role === 'admin' ? 'bg-purple-100 text-purple-800' :
                                        user.role === 'teacher' ? 'bg-blue-100 text-blue-800' : 'bg-green-100 text-green-800'
                                        }`}>
                                        {user.role}
                                    </span>
                                </td>
                                <td className="px-6 py-4">
                                    {user.approved ? (
                                        <span className="flex items-center text-green-600 text-xs font-bold gap-1"><Check className="w-3 h-3" /> Active</span>
                                    ) : (
                                        <span className="flex items-center text-amber-600 text-xs font-bold gap-1"><Clock className="w-3 h-3" /> Pending</span>
                                    )}
                                </td>
                                <td className="px-6 py-4 text-xs">
                                    {new Date(user.createdAt).toLocaleDateString()}
                                </td>
                                <td className="px-6 py-4 text-right">
                                    {user.role !== 'admin' && (
                                        <button
                                            onClick={() => toggleApproval(user.id, user.approved)}
                                            className={`px-3 py-1 rounded text-xs font-bold border transition-colors ${user.approved
                                                ? 'border-red-200 text-red-600 hover:bg-red-50'
                                                : 'border-green-200 text-green-600 hover:bg-green-50'
                                                }`}
                                        >
                                            {user.approved ? 'Suspend' : 'Approve'}
                                        </button>
                                    )}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
}
