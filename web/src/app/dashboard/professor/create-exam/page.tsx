'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { db, auth } from '@/lib/firebase';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { onAuthStateChanged } from 'firebase/auth';
import Sidebar from '@/components/ProfSidebar';
import {
    FileSignature,
    ListChecks,
    Plus,
    Save,
    Trash2,
    X,
    Home,
    ChevronRight,
    Loader2
} from 'lucide-react';

interface Question {
    questionText: string;
    marks: number;
    negativeMarking: boolean;
    options: string[];
    correct: number[];
    type: string;
}

export default function CreateExamPage() {
    const router = useRouter();
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);

    // Form State
    const [testName, setTestName] = useState('');
    const [startDateTime, setStartDateTime] = useState('');
    const [endDateTime, setEndDateTime] = useState('');
    const [duration, setDuration] = useState<number | ''>('');
    const [description, setDescription] = useState('');

    // Questions State
    const [questions, setQuestions] = useState<Question[]>([]);

    // Modal State
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [qText, setQText] = useState('');
    const [qMarks, setQMarks] = useState<number | ''>('');
    const [qType, setQType] = useState('mcq_single');
    const [qNegative, setQNegative] = useState(false);
    const [options, setOptions] = useState<string[]>(['', '', '', '']);
    const [correctIndices, setCorrectIndices] = useState<number[]>([]);

    useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, (user) => {
            if (!user) {
                router.push('/login');
            } else {
                setLoading(false);
            }
        });
        return () => unsubscribe();
    }, [router]);

    // --- Handlers ---

    const handleOptionChange = (index: number, value: string) => {
        const newOpts = [...options];
        newOpts[index] = value;
        setOptions(newOpts);
    };

    const toggleCorrectOption = (index: number) => {
        if (qType === 'mcq_single') {
            // Toggle off if already selected, otherwise exclusively select this one
            if (correctIndices.includes(index)) {
                setCorrectIndices([]);
            } else {
                setCorrectIndices([index]);
            }
        } else {
            // Multiple support
            if (correctIndices.includes(index)) {
                setCorrectIndices(correctIndices.filter(i => i !== index));
            } else {
                setCorrectIndices([...correctIndices, index]);
            }
        }
    };

    const addQuestion = () => {
        if (!qText || !qMarks || correctIndices.length === 0 || options.some(o => !o.trim())) {
            alert("Please fill all fields and select correct option(s).");
            return;
        }

        const newQ: Question = {
            questionText: qText,
            marks: Number(qMarks),
            negativeMarking: qNegative,
            options: [...options], // copy
            correct: [...correctIndices], // copy
            type: qType
        };

        setQuestions([...questions, newQ]);
        setIsModalOpen(false);

        // Reset Modal
        setQText('');
        setQMarks('');
        setQNegative(false);
        setOptions(['', '', '', '']);
        setCorrectIndices([]);
    };

    const removeQuestion = (idx: number) => {
        setQuestions(questions.filter((_, i) => i !== idx));
    };

    const saveExam = async () => {
        if (!testName || !startDateTime || !endDateTime || !duration || questions.length === 0) {
            alert("Please fill in all exam fields and add at least one question.");
            return;
        }

        setSubmitting(true);
        try {
            const user = auth.currentUser;
            if (!user) throw new Error("Not authenticated");

            await addDoc(collection(db, "exams"), {
                testName,
                duration: Number(duration),
                startDateTime,
                endDateTime,
                description,
                questions,
                createdBy: user.uid,
                createdAt: serverTimestamp()
            });

            alert("Exam created successfully!");
            router.push('/dashboard/professor');
        } catch (error: any) {
            console.error("Save Error:", error);
            alert("Failed to save exam: " + error.message);
            setSubmitting(false);
        }
    };

    if (loading) return <div className="h-screen flex items-center justify-center"><Loader2 className="animate-spin w-10 h-10 text-blue-600" /></div>;

    return (
        <div className="bg-gray-50 min-h-screen font-sans text-gray-900">
            <Sidebar />
            <div className="p-4 sm:ml-64">
                <div className="p-4 mt-10 sm:mt-0">

                    {/* Breadcrumb & Header */}
                    <div className="mb-8">
                        <nav className="flex mb-4 text-sm text-gray-500">
                            <ol className="inline-flex items-center space-x-1 md:space-x-3">
                                <li className="flex items-centerhover:text-blue-600"><Home className="w-4 h-4 mr-2" /> Home</li>
                                <li><span className="mx-2">/</span></li>
                                <li>Create Exam</li>
                            </ol>
                        </nav>
                        <h1 className="text-3xl font-bold text-gray-900">Create New Exam</h1>
                        <p className="text-gray-500 mt-1">Set up exam details and add questions.</p>
                    </div>

                    {/* 1. Exam Details Form */}
                    <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 mb-6">
                        <h2 className="text-lg font-bold text-gray-900 mb-4 flex items-center">
                            <FileSignature className="w-5 h-5 mr-2 text-blue-600" /> Exam Details
                        </h2>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div className="md:col-span-2">
                                <label className="block mb-2 text-sm font-medium text-gray-900">Exam Title</label>
                                <input type="text" value={testName} onChange={(e) => setTestName(e.target.value)} className="bg-gray-50 border border-gray-300 text-gray-900 text-sm rounded-lg focus:ring-blue-500 focus:border-blue-500 block w-full p-2.5" placeholder="e.g. Mid-Term Physics 2024" required />
                            </div>
                            <div>
                                <label className="block mb-2 text-sm font-medium text-gray-900">Start Date & Time</label>
                                <input type="datetime-local" value={startDateTime} onChange={(e) => setStartDateTime(e.target.value)} className="bg-gray-50 border border-gray-300 text-gray-900 text-sm rounded-lg focus:ring-blue-500 focus:border-blue-500 block w-full p-2.5" required />
                            </div>
                            <div>
                                <label className="block mb-2 text-sm font-medium text-gray-900">End Date & Time</label>
                                <input type="datetime-local" value={endDateTime} onChange={(e) => setEndDateTime(e.target.value)} className="bg-gray-50 border border-gray-300 text-gray-900 text-sm rounded-lg focus:ring-blue-500 focus:border-blue-500 block w-full p-2.5" required />
                            </div>
                            <div>
                                <label className="block mb-2 text-sm font-medium text-gray-900">Duration (Minutes)</label>
                                <input type="number" min="1" value={duration} onChange={(e) => setDuration(Number(e.target.value))} className="bg-gray-50 border border-gray-300 text-gray-900 text-sm rounded-lg focus:ring-blue-500 focus:border-blue-500 block w-full p-2.5" placeholder="60" required />
                            </div>
                            <div className="md:col-span-2">
                                <label className="block mb-2 text-sm font-medium text-gray-900">Description / Instructions</label>
                                <textarea rows={3} value={description} onChange={(e) => setDescription(e.target.value)} className="block p-2.5 w-full text-sm text-gray-900 bg-gray-50 rounded-lg border border-gray-300 focus:ring-blue-500 focus:border-blue-500" placeholder="Instructions..."></textarea>
                            </div>
                        </div>
                    </div>

                    {/* 2. Questions Section */}
                    <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
                        <div className="flex justify-between items-center mb-4">
                            <h2 className="text-lg font-bold text-gray-900 flex items-center">
                                <ListChecks className="w-5 h-5 mr-2 text-blue-600" /> Questions
                            </h2>
                            <button onClick={() => setIsModalOpen(true)} className="text-white bg-blue-700 hover:bg-blue-800 focus:ring-4 focus:ring-blue-300 font-medium rounded-lg text-sm px-5 py-2.5 flex items-center">
                                <Plus className="w-4 h-4 mr-2" /> Add Question
                            </button>
                        </div>

                        <div className="relative overflow-x-auto rounded-lg border border-gray-200">
                            <table className="w-full text-sm text-left text-gray-500">
                                <thead className="text-xs text-gray-700 uppercase bg-gray-50">
                                    <tr>
                                        <th className="px-6 py-3">#</th>
                                        <th className="px-6 py-3 w-1/2">Question Text</th>
                                        <th className="px-6 py-3 text-center">Marks</th>
                                        <th className="px-6 py-3 text-center">Negative</th>
                                        <th className="px-6 py-3 text-right">Actions</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {questions.length === 0 ? (
                                        <tr><td colSpan={5} className="px-6 py-8 text-center text-gray-400 italic">No questions added yet.</td></tr>
                                    ) : questions.map((q, i) => (
                                        <tr key={i} className="bg-white border-b hover:bg-gray-50">
                                            <th className="px-6 py-4 font-medium text-gray-900">{i + 1}</th>
                                            <td className="px-6 py-4 font-medium truncate max-w-xs">{q.questionText}</td>
                                            <td className="px-6 py-4 text-center">{q.marks}</td>
                                            <td className="px-6 py-4 text-center">{q.negativeMarking ? <span className="text-red-500 font-bold">Yes</span> : 'No'}</td>
                                            <td className="px-6 py-4 text-right">
                                                <button onClick={() => removeQuestion(i)} className="text-red-600 hover:text-red-900"><Trash2 className="w-4 h-4" /></button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>

                        <div className="flex items-center justify-between mt-6 pt-4 border-t border-gray-100">
                            <p className="text-sm text-gray-500">Total Questions: <span className="font-bold text-gray-900">{questions.length}</span></p>
                            <button onClick={saveExam} disabled={submitting} className={`flex items-center px-6 py-3 text-white rounded-lg font-medium text-sm transition-all ${submitting ? 'bg-green-400 cursor-not-allowed' : 'bg-green-700 hover:bg-green-800'}`}>
                                {submitting ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Saving...</> : <><Save className="w-4 h-4 mr-2" /> Save & Publish Exam</>}
                            </button>
                        </div>
                    </div>

                </div>
            </div>

            {/* Modal */}
            {isModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-gray-900/50 p-4">
                    <div className="bg-white rounded-lg shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
                        <div className="flex items-center justify-between p-4 border-b">
                            <h3 className="text-xl font-semibold text-gray-900">Add New Question</h3>
                            <button onClick={() => setIsModalOpen(false)} className="text-gray-400 hover:text-gray-900"><X className="w-6 h-6" /></button>
                        </div>
                        <div className="p-6 space-y-6">
                            <div className="grid grid-cols-2 gap-4">
                                <div className="col-span-2">
                                    <label className="block mb-2 text-sm font-medium text-gray-900">Question Text</label>
                                    <textarea value={qText} onChange={e => setQText(e.target.value)} rows={2} className="block w-full p-2.5 text-sm bg-gray-50 border border-gray-300 rounded-lg focus:ring-blue-500 focus:border-blue-500" placeholder="Type question..."></textarea>
                                </div>
                                <div>
                                    <label className="block mb-2 text-sm font-medium text-gray-900">Marks</label>
                                    <input type="number" value={qMarks} onChange={e => setQMarks(Number(e.target.value))} className="block w-full p-2.5 text-sm bg-gray-50 border border-gray-300 rounded-lg" placeholder="1" />
                                </div>
                                <div>
                                    <label className="block mb-2 text-sm font-medium text-gray-900">Type</label>
                                    <select value={qType} onChange={e => setQType(e.target.value)} className="block w-full p-2.5 text-sm bg-gray-50 border border-gray-300 rounded-lg">
                                        <option value="mcq_single">Single Correct</option>
                                        <option value="mcq_multiple">Multi Correct</option>
                                    </select>
                                </div>
                            </div>
                            <div className="flex items-center">
                                <input id="neg" type="checkbox" checked={qNegative} onChange={e => setQNegative(e.target.checked)} className="w-4 h-4 text-blue-600 bg-gray-100 border-gray-300 rounded" />
                                <label htmlFor="neg" className="ml-2 text-sm font-medium text-gray-900">Negative Marking?</label>
                            </div>
                            <div>
                                <label className="block mb-2 text-sm font-medium text-gray-900">Options <span className="text-xs text-gray-500 font-normal">(Click option to mark as correct)</span></label>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                    {options.map((opt, i) => (
                                        <input
                                            key={i}
                                            type="text"
                                            value={opt}
                                            onChange={(e) => handleOptionChange(i, e.target.value)}
                                            onClick={() => toggleCorrectOption(i)} // Single click for demo simplicity to toggle correct
                                            className={`block w-full p-2.5 text-sm border rounded-lg cursor-pointer transition-all ${correctIndices.includes(i)
                                                    ? 'bg-blue-50 border-blue-500 ring-2 ring-blue-500'
                                                    : 'bg-gray-50 border-gray-300 hover:bg-gray-100'
                                                }`}
                                            placeholder={`Option ${i + 1}`}
                                        />
                                    ))}
                                </div>
                            </div>
                        </div>
                        <div className="flex items-center p-6 border-t border-gray-200 bg-gray-50 rounded-b">
                            <button onClick={addQuestion} className="text-white bg-blue-700 hover:bg-blue-800 font-medium rounded-lg text-sm px-5 py-2.5 text-center">Add to Exam</button>
                            <button onClick={() => setIsModalOpen(false)} className="ml-3 text-gray-500 bg-white hover:bg-gray-100 border border-gray-200 font-medium rounded-lg text-sm px-5 py-2.5">Cancel</button>
                        </div>
                    </div>
                </div>
            )}

        </div>
    );
}
