'use client';

import { useState } from 'react';
import { AlertCircle, AlertTriangle, CheckCircle, Info, Filter, Search, X } from 'lucide-react';

interface Violation {
    id: string;
    examId?: string;
    examTitle?: string;
    type: string;
    message: string;
    detectedAt: string;
}

export default function ViolationsList({ violations }: { violations: Violation[] }) {
    const [filter, setFilter] = useState('all');
    const [search, setSearch] = useState('');
    const [selectedExamTitle, setSelectedExamTitle] = useState<string | null>(null);

    const filtered = violations.filter(v => {
        const matchesSearch = v.examTitle?.toLowerCase().includes(search.toLowerCase()) ||
            v.type.toLowerCase().includes(search.toLowerCase());

        if (filter === 'all') return matchesSearch;
        // Simple heuristic for demo: assume 'face' or 'tab' is critical, others warning
        const isCritical = v.type.toLowerCase().includes('face') || v.type.toLowerCase().includes('tab') || v.type.toLowerCase().includes('window');

        if (filter === 'critical') return matchesSearch && isCritical;
        if (filter === 'warning') return matchesSearch && !isCritical;

        return matchesSearch;
    });

    const getSeverityDetails = (type: string) => {
        const t = type.toLowerCase();
        if (t.includes('face') || t.includes('person')) return {
            color: 'text-red-700 bg-red-50 border-red-200',
            icon: <AlertCircle className="w-5 h-5 text-red-600" />,
            badge: 'High Severity'
        };
        if (t.includes('tab') || t.includes('blur') || t.includes('focus')) return {
            color: 'text-amber-700 bg-amber-50 border-amber-200',
            icon: <AlertTriangle className="w-5 h-5 text-amber-600" />,
            badge: 'Medium Risk'
        };
        return {
            color: 'text-blue-700 bg-blue-50 border-blue-200',
            icon: <Info className="w-5 h-5 text-blue-600" />,
            badge: 'Log'
        };
    };

    return (
        <div>
            {/* Filters */}
            <div className="flex flex-col sm:flex-row justify-between items-center mb-6 gap-4">
                <div className="flex items-center space-x-2 bg-white p-1 rounded-lg border border-gray-200 shadow-sm">
                    <button onClick={() => setFilter('all')} className={`px-4 py-2 text-sm font-medium rounded-md transition-all ${filter === 'all' ? 'bg-gray-900 text-white shadow' : 'text-gray-500 hover:text-gray-900'}`}>All</button>
                    <button onClick={() => setFilter('critical')} className={`px-4 py-2 text-sm font-medium rounded-md transition-all ${filter === 'critical' ? 'bg-red-600 text-white shadow' : 'text-gray-500 hover:text-red-600'}`}>Critical</button>
                    <button onClick={() => setFilter('warning')} className={`px-4 py-2 text-sm font-medium rounded-md transition-all ${filter === 'warning' ? 'bg-amber-500 text-white shadow' : 'text-gray-500 hover:text-amber-600'}`}>Warnings</button>
                </div>

                <div className="relative w-full sm:w-64">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                    <input
                        type="text"
                        placeholder="Search violations..."
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        className="w-full pl-9 pr-4 py-2 text-sm border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                    />
                </div>
            </div>

            {/* Grid */}
            {/* Grid */}
            {/* Exam Summary Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {Object.entries(filtered.reduce((acc, v) => {
                    const key = v.examTitle || 'Unknown Exam';
                    if (!acc[key]) acc[key] = [];
                    acc[key].push(v);
                    return acc;
                }, {} as Record<string, Violation[]>)).map(([examTitle, examViolations]) => {
                    const criticalCount = examViolations.filter(v => v.type.toLowerCase().includes('face') || v.type.toLowerCase().includes('tab')).length;
                    const latest = examViolations.sort((a, b) => new Date(b.detectedAt).getTime() - new Date(a.detectedAt).getTime())[0];

                    return (
                        <div key={examTitle} className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 flex flex-col hover:shadow-md transition-shadow">
                            <div className="flex justify-between items-start mb-4">
                                <div className="p-3 bg-red-50 text-red-600 rounded-lg">
                                    <AlertTriangle className="w-6 h-6" />
                                </div>
                                <span className="bg-gray-100 text-gray-600 text-xs font-bold px-2 py-1 rounded-full">{examViolations.length} Flags</span>
                            </div>

                            <h3 className="text-lg font-bold text-gray-900 mb-1">{examTitle}</h3>
                            <p className="text-sm text-gray-500 mb-4">Last detected: {new Date(latest.detectedAt).toLocaleDateString()}</p>

                            <div className="flex gap-2 mb-6">
                                {criticalCount > 0 && (
                                    <span className="text-xs bg-red-100 text-red-700 px-2 py-1 rounded font-medium">
                                        {criticalCount} Critical
                                    </span>
                                )}
                                <span className="text-xs bg-blue-50 text-blue-700 px-2 py-1 rounded font-medium">
                                    {examViolations.length - criticalCount} Warnings
                                </span>
                            </div>

                            <button
                                onClick={() => setSelectedExamTitle(examTitle)}
                                className="mt-auto w-full py-2 bg-white border border-gray-200 text-gray-700 font-bold rounded-lg hover:bg-gray-50 transition-colors"
                            >
                                View Details
                            </button>
                        </div>
                    );
                })}

                {filtered.length === 0 && (
                    <div className="col-span-full text-center py-20 bg-white rounded-xl border border-dashed border-gray-300">
                        <div className="w-16 h-16 bg-green-50 rounded-full flex items-center justify-center mx-auto mb-4">
                            <CheckCircle className="w-8 h-8 text-green-500" />
                        </div>
                        <h3 className="text-lg font-bold text-gray-900">Good Job!</h3>
                        <p className="text-gray-500">No violations found matching your filters.</p>
                    </div>
                )}
            </div>

            {/* Modal */}
            {selectedExamTitle && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in duration-200">
                    <div className="bg-white rounded-2xl shadow-xl w-full max-w-2xl max-h-[80vh] flex flex-col animate-in zoom-in-95 duration-200">
                        <div className="p-6 border-b border-gray-100 flex justify-between items-center sticky top-0 bg-white rounded-t-2xl z-10">
                            <div>
                                <h2 className="text-xl font-bold text-gray-900">{selectedExamTitle}</h2>
                                <p className="text-sm text-gray-500">Full violation history for this session</p>
                            </div>
                            <button
                                onClick={() => setSelectedExamTitle(null)}
                                className="p-2 hover:bg-gray-100 rounded-full transition-colors"
                            >
                                <X className="w-6 h-6 text-gray-400" />
                            </button>
                        </div>

                        <div className="p-6 overflow-y-auto space-y-4">
                            {filtered.filter(v => v.examTitle === selectedExamTitle).map((v) => {
                                const { color, icon, badge } = getSeverityDetails(v.type);
                                return (
                                    <div key={v.id} className={`p-4 rounded-xl border ${color} bg-white flex gap-4 items-start`}>
                                        <div className={`p-2 rounded-full flex-shrink-0 ${color.split(' ')[1]}`}>
                                            {icon}
                                        </div>
                                        <div>
                                            <div className="flex items-center gap-2 mb-1">
                                                <h4 className="font-bold text-gray-900 text-sm">{v.type || 'Violation Detected'}</h4>
                                                <span className={`text-[10px] font-bold px-2 py-0.5 rounded uppercase ${color}`}>{badge}</span>
                                            </div>
                                            <p className="text-gray-600 text-sm mb-2">{v.message}</p>
                                            <div className="text-xs text-gray-400 font-medium">
                                                {new Date(v.detectedAt).toLocaleTimeString()} · {new Date(v.detectedAt).toLocaleDateString()}
                                            </div>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>

                        <div className="p-4 border-t border-gray-100 bg-gray-50 rounded-b-2xl text-right">
                            <button
                                onClick={() => setSelectedExamTitle(null)}
                                className="px-6 py-2 bg-gray-900 text-white font-bold rounded-lg hover:bg-gray-800"
                            >
                                Close
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
