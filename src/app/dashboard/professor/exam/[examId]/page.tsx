'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter, useParams } from 'next/navigation';
import { db, auth } from '@/lib/firebase';
import { collection, getDocs, doc, getDoc } from 'firebase/firestore';
import { onAuthStateChanged } from 'firebase/auth';
import Sidebar from '@/components/ProfSidebar';
import {
    FileText, Calendar, Clock, ArrowLeft, Users,
    BarChart2, AlertTriangle, Eye, X, Loader2, Activity, ShieldAlert
} from 'lucide-react';

interface Exam {
    id: string;
    testName: string;
    duration: number;
    startDateTime: string;
    questions?: any[];
}

interface Submission {
    id: string;
    studentName: string;
    studentEmail: string;
    submittedAt: string;
    totalScore: number;
    studentId?: string;
}

interface Violation {
    id: string;
    studentEmail: string;
    studentId?: string;
    violationType?: string; // Backwards compatible
    type?: string;
    message?: string;
    detectedAt?: string;
    timestamp?: string;
    riskScore?: number;
    riskBand?: 'GREEN' | 'AMBER' | 'RED';
}

interface StudentRiskProfile {
    maxScore: number;
    currentBand: 'GREEN' | 'AMBER' | 'RED';
    violationCount: number;
}

export default function ExamDetailsPage() {
    const params = useParams();
    const examId = params?.examId as string;
    const router = useRouter();

    const [loading, setLoading] = useState(true);
    const [exam, setExam] = useState<Exam | null>(null);
    const [submissions, setSubmissions] = useState<Submission[]>([]);
    const [violations, setViolations] = useState<Violation[]>([]);

    // Derived state
    const [riskProfiles, setRiskProfiles] = useState<Record<string, StudentRiskProfile>>({}); // Key: Email

    // Modal
    const [selectedStudentEmail, setSelectedStudentEmail] = useState<string | null>(null);

    useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, (user) => {
            if (!user) {
                router.push('/login');
            } else {
                fetchData(user);
            }
        });
        return () => unsubscribe();
    }, [router, examId]);

    const fetchData = async (user: any) => {
        try {
            // 1. Fetch Exam
            const examRef = doc(db, 'exams', examId);
            const examSnap = await getDoc(examRef);
            if (!examSnap.exists()) {
                alert("Exam not found");
                router.push('/dashboard/professor/exams');
                return;
            }
            setExam({ id: examSnap.id, ...examSnap.data() } as Exam);

            // 2. Fetch Submissions
            const subRef = collection(db, `exams/${examId}/submissions`);
            const subSnap = await getDocs(subRef);
            const subList = subSnap.docs.map(d => ({ id: d.id, ...d.data() } as Submission));
            subList.sort((a, b) => b.totalScore - a.totalScore);
            setSubmissions(subList);

            // 3. Fetch Violations (Support both root logging if necessary, but ideally scoped)
            // Note: Our updated API logs to `exams/{examId}/violations`.
            const violRef = collection(db, `exams/${examId}/violations`);
            const violSnap = await getDocs(violRef);
            const violList = violSnap.docs.map(d => ({ id: d.id, ...d.data() } as Violation));
            setViolations(violList);

            // 4. Calculate Risk Profiles
            const profiles: Record<string, StudentRiskProfile> = {};

            // Initialize for all submissions
            subList.forEach(sub => {
                profiles[sub.studentEmail] = { maxScore: 0, currentBand: 'GREEN', violationCount: 0 };
            });

            // Process Violations
            // Since we capture email in some logs or link by ID. 
            // The API logs `studentId`. linking by `studentId` is safer, but UI uses email.
            // Let's assume we can map studentId -> Email via the submission list if needed, or if logs have email.
            // Current API `AttemptExamPage` logs studentId. Submission has both.

            const studentIdToEmail: Record<string, string> = {};
            subList.forEach(s => { if (s.studentId) studentIdToEmail[s.studentId] = s.studentEmail; });

            violList.forEach(v => {
                // Determine Email
                // Backward compat: check studentEmail first, then map ID
                let email = v.studentEmail;
                if (!email && v.studentId && studentIdToEmail[v.studentId]) {
                    email = studentIdToEmail[v.studentId];
                }

                if (email && profiles[email]) {
                    profiles[email].violationCount++;
                    const score = v.riskScore || 0;
                    if (score > profiles[email].maxScore) {
                        profiles[email].maxScore = score;
                    }
                    // Sticky band: If ever RED, stay RED.
                    if (v.riskBand === 'RED') profiles[email].currentBand = 'RED';
                    else if (v.riskBand === 'AMBER' && profiles[email].currentBand !== 'RED') profiles[email].currentBand = 'AMBER';
                }
            });

            setRiskProfiles(profiles);
            setLoading(false);
        } catch (error) {
            console.error(error);
            setLoading(false);
        }
    };

    // Stats
    const avgScore = submissions.length > 0
        ? (submissions.reduce((acc, curr) => acc + Number(curr.totalScore || 0), 0) / submissions.length).toFixed(1)
        : 0;

    const getViolationsForStudent = (email: string) => {
        // Need to match by ID or Email
        const sub = submissions.find(s => s.studentEmail === email);
        const studentId = sub?.studentId;

        return violations.filter(v =>
            v.studentEmail === email || (studentId && v.studentId === studentId)
        ).sort((a, b) => {
            const tA = new Date(a.timestamp || a.detectedAt || 0).getTime();
            const tB = new Date(b.timestamp || b.detectedAt || 0).getTime();
            return tB - tA;
        });
    };

    if (loading) return <div className="h-screen flex items-center justify-center bg-gray-50"><Loader2 className="animate-spin w-10 h-10 text-blue-600" /></div>;

    return (
        <div className="bg-gray-50 min-h-screen font-sans text-gray-900">
            <Sidebar />
            <div className="p-4 sm:ml-64">
                <div className="p-4 mt-10 sm:mt-0">

                    {/* Header */}
                    <div className="mb-8">
                        <Link href="/dashboard/professor/exams" className="inline-flex items-center text-sm text-gray-500 hover:text-blue-600 mb-4 transition-colors">
                            <ArrowLeft className="w-4 h-4 mr-1" /> Back to My Exams
                        </Link>

                        <div className="flex flex-col md:flex-row md:items-start justify-between gap-6">
                            <div>
                                <h1 className="text-3xl font-bold text-gray-900 mb-2">{exam?.testName}</h1>
                                <div className="flex flex-wrap items-center gap-4 text-sm text-gray-500">
                                    <div className="flex items-center"><Calendar className="w-4 h-4 mr-1.5" /> {exam ? new Date(exam.startDateTime).toLocaleDateString() : '-'}</div>
                                    <div className="flex items-center"><Clock className="w-4 h-4 mr-1.5" /> {exam?.duration} mins</div>
                                    <div className="flex items-center"><FileText className="w-4 h-4 mr-1.5" /> {exam?.questions?.length || 0} Questions</div>
                                </div>
                            </div>

                            <div className="flex gap-4">
                                <div className="bg-white p-4 rounded-xl border border-gray-100 shadow-sm min-w-[120px]">
                                    <div className="flex items-center text-gray-500 text-xs font-bold uppercase tracking-wider mb-1">
                                        <Users className="w-3 h-3 mr-1" /> Submitted
                                    </div>
                                    <div className="text-2xl font-bold text-gray-900">{submissions.length}</div>
                                </div>
                                <div className="bg-white p-4 rounded-xl border border-gray-100 shadow-sm min-w-[120px]">
                                    <div className="flex items-center text-gray-500 text-xs font-bold uppercase tracking-wider mb-1">
                                        <BarChart2 className="w-3 h-3 mr-1" /> Avg Score
                                    </div>
                                    <div className="text-2xl font-bold text-blue-600">{avgScore}</div>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Submissions Table */}
                    <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
                        <div className="p-6 border-b border-gray-100 flex justify-between items-center">
                            <h3 className="text-lg font-bold text-gray-900">Student Results & Proctoring Analysis</h3>
                        </div>
                        <div className="overflow-x-auto">
                            <table className="w-full text-sm text-left text-gray-500">
                                <thead className="text-xs text-gray-700 uppercase bg-gray-50">
                                    <tr>
                                        <th className="px-6 py-3">Rank</th>
                                        <th className="px-6 py-3">Student Name</th>
                                        <th className="px-6 py-3 text-center">Score</th>
                                        <th className="px-6 py-3">Integrity Risk</th>
                                        <th className="px-6 py-3 text-right">Submitted At</th>
                                        <th className="px-6 py-3 text-center">Actions</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {submissions.length > 0 ? submissions.map((sub, i) => {
                                        const profile = riskProfiles[sub.studentEmail] || { maxScore: 0, currentBand: 'GREEN', violationCount: 0 };

                                        let riskColor = "bg-green-100 text-green-800";
                                        let barColor = "bg-green-500";
                                        if (profile.currentBand === 'RED' || profile.maxScore > 50) {
                                            riskColor = "bg-red-100 text-red-800";
                                            barColor = "bg-red-500";
                                        } else if (profile.currentBand === 'AMBER' || profile.maxScore > 20) {
                                            riskColor = "bg-yellow-100 text-yellow-800";
                                            barColor = "bg-yellow-500";
                                        }

                                        return (
                                            <tr key={sub.id} className="bg-white border-b hover:bg-gray-50">
                                                <td className="px-6 py-4 font-bold text-gray-400">#{i + 1}</td>
                                                <td className="px-6 py-4">
                                                    <div className="font-medium text-gray-900">{sub.studentName}</div>
                                                    <div className="text-xs text-gray-400">{sub.studentEmail}</div>
                                                </td>
                                                <td className="px-6 py-4 text-center">
                                                    <span className="bg-blue-50 text-blue-700 text-sm font-bold px-3 py-1 rounded-full">{sub.totalScore}</span>
                                                </td>
                                                <td className="px-6 py-4">
                                                    <div className="w-full max-w-[140px]">
                                                        <div className="flex justify-between text-xs mb-1">
                                                            <span className={`font-bold ${profile.maxScore > 50 ? 'text-red-600' : 'text-gray-600'}`}>
                                                                {profile.maxScore > 50 ? 'Critical' : profile.maxScore > 20 ? 'Moderate' : 'Low'} Risk
                                                            </span>
                                                            <span className="text-gray-400">{profile.maxScore}/100</span>
                                                        </div>
                                                        <div className="w-full bg-gray-200 rounded-full h-1.5">
                                                            <div className={`h-1.5 rounded-full ${barColor}`} style={{ width: `${Math.min(100, profile.maxScore)}%` }}></div>
                                                        </div>
                                                        {profile.violationCount > 0 && <div className="text-[10px] text-gray-400 mt-1">{profile.violationCount} flags logged</div>}
                                                    </div>
                                                </td>
                                                <td className="px-6 py-4 text-right text-xs">
                                                    {new Date(sub.submittedAt).toLocaleDateString()}
                                                </td>
                                                <td className="px-6 py-4 text-center">
                                                    {profile.violationCount > 0 && (
                                                        <button
                                                            onClick={() => setSelectedStudentEmail(sub.studentEmail)}
                                                            className="text-blue-600 hover:text-blue-800 font-medium text-xs flex items-center justify-center mx-auto border border-blue-200 bg-blue-50 px-3 py-1.5 rounded-lg transition-colors hover:bg-blue-100"
                                                        >
                                                            <Eye className="w-3 h-3 mr-1.5" /> Analyze
                                                        </button>
                                                    )}
                                                </td>
                                            </tr>
                                        );
                                    }) : (
                                        <tr><td colSpan={6} className="px-6 py-8 text-center text-gray-400">No submissions yet.</td></tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>

                </div>
            </div>

            {/* Detailed Analysis Modal */}
            {selectedStudentEmail && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-md animate-in fade-in duration-200">
                    <div className="bg-white rounded-xl shadow-2xl w-full max-w-2xl max-h-[85vh] flex flex-col">
                        <div className="p-6 border-b border-gray-100 flex items-center justify-between bg-gray-50 rounded-t-xl">
                            <div className="flex items-center gap-3">
                                <div className="p-2 bg-white border border-gray-200 rounded-lg">
                                    <Activity className="w-6 h-6 text-blue-600" />
                                </div>
                                <div>
                                    <h3 className="text-lg font-bold text-gray-900">Integrity Analysis</h3>
                                    <p className="text-sm text-gray-500">{selectedStudentEmail}</p>
                                </div>
                            </div>
                            <button onClick={() => setSelectedStudentEmail(null)} className="p-2 hover:bg-white rounded-full transition-colors text-gray-400 hover:text-gray-600">
                                <X className="w-6 h-6" />
                            </button>
                        </div>

                        <div className="p-6 overflow-y-auto flex-1 bg-white">
                            <div className="space-y-4">
                                {getViolationsForStudent(selectedStudentEmail).map((v, idx) => {
                                    const time = new Date(v.timestamp || v.detectedAt || 0);
                                    const isRed = v.riskBand === 'RED' || (v.riskScore || 0) > 40;

                                    return (
                                        <div key={v.id || idx} className={`flex gap-4 p-4 rounded-xl border ${isRed ? 'border-red-100 bg-red-50/50' : 'border-gray-100 hover:border-blue-100 hover:bg-blue-50/30'} transition-all`}>
                                            <div className="flex flex-col items-center">
                                                <div className={`w-8 h-8 rounded-full flex items-center justify-center ${isRed ? 'bg-red-100 text-red-600' : 'bg-blue-100 text-blue-600'}`}>
                                                    {isRed ? <ShieldAlert className="w-4 h-4" /> : <AlertTriangle className="w-4 h-4" />}
                                                </div>
                                                {idx !== getViolationsForStudent(selectedStudentEmail).length - 1 && (
                                                    <div className="w-0.5 flex-1 bg-gray-100 my-2"></div>
                                                )}
                                            </div>

                                            <div className="flex-1">
                                                <div className="flex justify-between items-start mb-1">
                                                    <h4 className={`font-bold text-sm ${isRed ? 'text-red-900' : 'text-gray-900'}`}>
                                                        {v.violationType || v.type || 'Anomaly Detected'}
                                                    </h4>
                                                    <span className="text-xs font-mono text-gray-400">{time.toLocaleTimeString()}</span>
                                                </div>

                                                <p className="text-sm text-gray-600 mb-2">{v.message || `Automated risk flag: ${v.violationType}`}</p>

                                                {(v.riskScore !== undefined) && (
                                                    <div className="flex items-center gap-3 mt-2">
                                                        <div className="text-[10px] font-bold uppercase tracking-wider text-gray-400">Risk Impact</div>
                                                        <div className="flex-1 h-1.5 bg-gray-200 rounded-full max-w-[100px]">
                                                            <div className={`h-1.5 rounded-full ${isRed ? 'bg-red-500' : 'bg-blue-500'}`} style={{ width: `${Math.min(100, v.riskScore)}%` }}></div>
                                                        </div>
                                                        <span className="text-xs font-bold text-gray-700">{Math.round(v.riskScore)}%</span>
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    )
                                })}
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
