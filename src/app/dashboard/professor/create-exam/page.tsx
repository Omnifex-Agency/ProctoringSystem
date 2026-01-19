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
    Sparkles,
    CheckCircle2,
    AlertCircle,
    Copy,
    GripVertical,
    Loader2,
    Check
} from 'lucide-react';

interface Question {
    id: string; // for key
    questionText: string;
    marks: number;
    negativeMarking: boolean;
    options: string[];
    correct: number[];
    type: 'mcq_single' | 'mcq_multiple';
}

export default function CreateExamPage() {
    const router = useRouter();
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [toast, setToast] = useState<{ type: 'success' | 'error', msg: string } | null>(null);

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
    const [editingId, setEditingId] = useState<string | null>(null); // If editing

    // Modal Form Fields
    const [qText, setQText] = useState('');
    const [qMarks, setQMarks] = useState<number | ''>(1);
    const [qType, setQType] = useState<'mcq_single' | 'mcq_multiple'>('mcq_single');
    const [qNegative, setQNegative] = useState(false);
    const [options, setOptions] = useState<string[]>(['', '']); // Start with 2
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

    // Toast Helper
    const showToast = (type: 'success' | 'error', msg: string) => {
        setToast({ type, msg });
        setTimeout(() => setToast(null), 3000);
    };

    // --- Modal Handlers ---

    const openModal = (question?: Question) => {
        if (question) {
            setEditingId(question.id);
            setQText(question.questionText);
            setQMarks(question.marks);
            setQType(question.type);
            setQNegative(question.negativeMarking);
            setOptions([...question.options]);
            setCorrectIndices([...question.correct]);
        } else {
            setEditingId(null);
            setQText('');
            setQMarks(1);
            setQType('mcq_single');
            setQNegative(false);
            setOptions(['', '', '', '']);
            setCorrectIndices([]);
        }
        setIsModalOpen(true);
    };

    const handleOptionChange = (index: number, value: string) => {
        const newOpts = [...options];
        newOpts[index] = value;
        setOptions(newOpts);
    };

    const addOptionField = () => {
        if (options.length >= 8) return showToast('error', "Max 8 options allowed");
        setOptions([...options, '']);
    };

    const removeOptionField = (index: number) => {
        if (options.length <= 2) return showToast('error', "Min 2 options required");

        const newOpts = options.filter((_, i) => i !== index);
        setOptions(newOpts);

        // Adjust correct indices
        // If the removed index was correct, remove it.
        // If a correct index was GREATER than removed index, decrement it.
        const newCorrect = correctIndices
            .filter(i => i !== index)
            .map(i => i > index ? i - 1 : i);
        setCorrectIndices(newCorrect);
    };

    const toggleCorrectOption = (index: number) => {
        if (qType === 'mcq_single') {
            setCorrectIndices(correctIndices.includes(index) ? [] : [index]);
        } else {
            if (correctIndices.includes(index)) {
                setCorrectIndices(correctIndices.filter(i => i !== index));
            } else {
                setCorrectIndices([...correctIndices, index]);
            }
        }
    };

    const saveQuestion = () => {
        if (!qText.trim()) return showToast('error', "Question text is required");
        if (!qMarks || Number(qMarks) <= 0) return showToast('error', "Marks must be > 0");
        if (options.some(o => !o.trim())) return showToast('error', "All options must be filled");
        if (correctIndices.length === 0) return showToast('error', "Select at least one correct answer");

        const newQ: Question = {
            id: editingId || crypto.randomUUID(),
            questionText: qText,
            marks: Number(qMarks),
            negativeMarking: qNegative,
            options: [...options],
            correct: [...correctIndices],
            type: qType
        };

        if (editingId) {
            setQuestions(questions.map(q => q.id === editingId ? newQ : q));
            showToast('success', "Question updated");
        } else {
            setQuestions([...questions, newQ]);
            showToast('success', "Question added");
        }
        setIsModalOpen(false);
    };

    const deleteQuestion = (id: string) => {
        if (confirm("Are you sure?")) {
            setQuestions(questions.filter(q => q.id !== id));
            showToast('success', "Question removed");
        }
    };

    const saveExam = async () => {
        if (!testName || !startDateTime || !endDateTime || !duration) {
            return showToast('error', "Please fill in all Exam Details");
        }
        if (questions.length === 0) {
            return showToast('error', "Add at least one question");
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
                questions, // Saves the full object
                createdBy: user.uid,
                createdAt: serverTimestamp()
            });

            showToast('success', "Exam Published Successfully!");
            setTimeout(() => router.push('/dashboard/professor'), 1500);
        } catch (error: any) {
            console.error("Save Error:", error);
            showToast('error', error.message || "Failed to save exam");
            setSubmitting(false);
        }
    };

    // AI State
    const [isAiGenerating, setIsAiGenerating] = useState(false);
    const [aiTopic, setAiTopic] = useState('');
    const [showAiModal, setShowAiModal] = useState(false);

    const handleMagicGenerate = async () => {
        if (!aiTopic.trim()) return showToast('error', "Please enter a topic");

        setIsAiGenerating(true);
        setShowAiModal(false); // Close input modal, show loading overlay or toast

        try {
            // Dynamic Import to avoid SSR issues with Transformers.js
            const { QuestionGenerator } = await import('@/lib/ai-generator');

            showToast('success', "AI Model Loading... (This happens once)");

            const generator = QuestionGenerator.getInstance();
            // Generate 3 questions
            const generated = await generator.generateQuestions(aiTopic, 3);

            if (generated.length === 0) {
                showToast('error', "AI couldn't structure valid questions. Try a simpler topic.");
                setIsAiGenerating(false);
                return;
            }

            const newQuestions: Question[] = generated.map(g => ({
                id: crypto.randomUUID(),
                questionText: g.questionText,
                marks: 1,
                negativeMarking: false,
                options: g.options,
                correct: [g.correctIndex],
                type: 'mcq_single'
            }));

            setQuestions(prev => [...prev, ...newQuestions]);
            showToast('success', `Generated ${newQuestions.length} Questions!`);
            setAiTopic('');

        } catch (error) {
            console.error("AI Error", error);
            showToast('error', "Failed to generate questions. Check console.");
        } finally {
            setIsAiGenerating(false);
        }
    };

    if (loading) return <div className="h-screen flex items-center justify-center bg-gray-50"><Loader2 className="animate-spin w-10 h-10 text-blue-600" /></div>;

    return (
        <div className="bg-gray-50 min-h-screen font-sans text-gray-900 pb-20">
            <Sidebar />

            {/* Toast Notification */}
            {toast && (
                <div className={`fixed top-4 right-4 z-[60] px-4 py-3 rounded-lg shadow-lg flex items-center space-x-2 animate-fade-in-down ${toast.type === 'success' ? 'bg-green-100 text-green-800 border border-green-200' : 'bg-red-100 text-red-800 border border-red-200'
                    }`}>
                    {toast.type === 'success' ? <CheckCircle2 className="w-5 h-5" /> : <AlertCircle className="w-5 h-5" />}
                    <span className="font-medium text-sm">{toast.msg}</span>
                </div>
            )}

            <div className="p-4 sm:ml-64">
                <div className="max-w-5xl mx-auto mt-10 sm:mt-0">

                    {/* Header */}
                    <div className="flex flex-col md:flex-row md:items-center justify-between mb-8 gap-4">
                        <div>
                            <nav className="flex mb-2 text-sm text-gray-500">
                                <ol className="inline-flex items-center space-x-1">
                                    <li className="hover:text-blue-600 flex items-center"><Home className="w-3 h-3 mr-1" /> Home</li>
                                    <li><span className="mx-2">/</span></li>
                                    <li>Create Exam</li>
                                </ol>
                            </nav>
                            <h1 className="text-3xl font-bold text-gray-900 tracking-tight">Design Assessment</h1>
                            <p className="text-gray-500">Configure exam settings and curate your question bank.</p>
                        </div>
                        <div className="flex items-center gap-3">
                            <button onClick={() => setShowAiModal(true)} className="flex items-center px-4 py-2 bg-purple-100 text-purple-700 rounded-lg hover:bg-purple-200 font-medium transition-colors text-sm border border-purple-200">
                                <Sparkles className="w-4 h-4 mr-2" />
                                AI Magic Fill
                            </button>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">

                        {/* Left Column: Exam Details */}
                        <div className="lg:col-span-1 space-y-6">
                            <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 sticky top-6">
                                <h2 className="text-lg font-bold text-gray-900 mb-5 flex items-center">
                                    <FileSignature className="w-5 h-5 mr-2 text-blue-600" /> Exam Configuration
                                </h2>

                                <div className="space-y-4">
                                    <div>
                                        <label className="block mb-1.5 text-xs font-semibold uppercase text-gray-500 tracking-wider">Title</label>
                                        <input type="text" value={testName} onChange={(e) => setTestName(e.target.value)} className="w-full bg-gray-50 border border-gray-200 text-gray-900 text-sm rounded-lg focus:ring-blue-500 focus:border-blue-500 block p-2.5 transition-all" placeholder="e.g. Finals 2024" />
                                    </div>

                                    <div className="grid grid-cols-2 gap-3">
                                        <div>
                                            <label className="block mb-1.5 text-xs font-semibold uppercase text-gray-500 tracking-wider">Start</label>
                                            <input type="datetime-local" value={startDateTime} onChange={(e) => setStartDateTime(e.target.value)} className="w-full bg-gray-50 border border-gray-200 text-gray-900 text-xs rounded-lg focus:ring-blue-500 focus:border-blue-500 block p-2.5" />
                                        </div>
                                        <div>
                                            <label className="block mb-1.5 text-xs font-semibold uppercase text-gray-500 tracking-wider">End</label>
                                            <input type="datetime-local" value={endDateTime} onChange={(e) => setEndDateTime(e.target.value)} className="w-full bg-gray-50 border border-gray-200 text-gray-900 text-xs rounded-lg focus:ring-blue-500 focus:border-blue-500 block p-2.5" />
                                        </div>
                                    </div>

                                    <div>
                                        <label className="block mb-1.5 text-xs font-semibold uppercase text-gray-500 tracking-wider">Duration (Min)</label>
                                        <input type="number" value={duration} onChange={(e) => setDuration(Number(e.target.value))} className="w-full bg-gray-50 border border-gray-200 text-gray-900 text-sm rounded-lg focus:ring-blue-500 focus:border-blue-500 block p-2.5" placeholder="60" />
                                    </div>

                                    <div>
                                        <label className="block mb-1.5 text-xs font-semibold uppercase text-gray-500 tracking-wider">Instructions</label>
                                        <textarea rows={4} value={description} onChange={(e) => setDescription(e.target.value)} className="w-full bg-gray-50 border border-gray-200 text-gray-900 text-sm rounded-lg focus:ring-blue-500 focus:border-blue-500 block p-2.5" placeholder="Rules & guidelines..."></textarea>
                                    </div>
                                </div>

                                <div className="mt-8 pt-6 border-t border-gray-100">
                                    <button onClick={saveExam} disabled={submitting} className={`w-full flex justify-center items-center px-5 py-3 text-white rounded-xl font-bold shadow-lg shadow-blue-200 transition-all transform hover:scale-[1.02] ${submitting ? 'bg-blue-400' : 'bg-blue-600 hover:bg-blue-700'}`}>
                                        {submitting ? <Loader2 className="w-5 h-5 animate-spin" /> : <><Save className="w-5 h-5 mr-2" /> Publish Exam</>}
                                    </button>
                                </div>
                            </div>
                        </div>

                        {/* Right Column: Questions */}
                        <div className="lg:col-span-2 space-y-6">
                            <div className="bg-white rounded-xl shadow-sm border border-gray-100 flex flex-col min-h-[600px]">
                                <div className="p-6 border-b border-gray-100 flex justify-between items-center bg-gray-50/50 rounded-t-xl">
                                    <h2 className="text-lg font-bold text-gray-900 flex items-center">
                                        <ListChecks className="w-5 h-5 mr-2 text-blue-600" />
                                        Questions <span className="ml-2 bg-blue-100 text-blue-800 text-xs font-bold px-2.5 py-0.5 rounded-full">{questions.length}</span>
                                    </h2>
                                    <button onClick={() => openModal()} className="text-white bg-blue-600 hover:bg-blue-700 font-medium rounded-lg text-sm px-4 py-2 flex items-center shadow-sm transition-all hover:shadow-md">
                                        <Plus className="w-4 h-4 mr-2" /> Add New
                                    </button>
                                </div>

                                <div className="p-6 flex-1 space-y-4">
                                    {questions.length === 0 ? (
                                        <div className="h-full flex flex-col items-center justify-center text-center p-10 border-2 border-dashed border-gray-200 rounded-xl bg-gray-50/50">
                                            <div className="bg-white p-4 rounded-full shadow-sm mb-4">
                                                <Copy className="w-8 h-8 text-gray-400" />
                                            </div>
                                            <h3 className="text-lg font-medium text-gray-900">No questions yet</h3>
                                            <p className="text-gray-500 max-w-sm mt-2">Start by adding questions manually or use our AI Magic Fill to get started quickly.</p>
                                            <button onClick={() => openModal()} className="mt-6 text-blue-600 font-medium hover:text-blue-700 hover:underline">Create manually</button>
                                        </div>
                                    ) : (
                                        questions.map((q, i) => (
                                            <div key={q.id} className="group relative bg-white border border-gray-100 rounded-xl p-5 hover:border-blue-300 hover:shadow-md transition-all">
                                                <div className="flex justify-between items-start">
                                                    <div className="flex items-start gap-3">
                                                        <span className="flex-shrink-0 w-6 h-6 rounded bg-gray-100 text-gray-600 text-xs font-bold flex items-center justify-center mt-0.5">{i + 1}</span>
                                                        <div>
                                                            <h4 className="font-semibold text-gray-900 pr-8">{q.questionText}</h4>
                                                            <div className="flex items-center gap-3 mt-2">
                                                                <span className="text-xs font-medium text-gray-500 bg-gray-100 px-2 py-0.5 rounded">{q.type === 'mcq_single' ? 'Single Choice' : 'Multi Choice'}</span>
                                                                <span className="text-xs font-medium text-blue-600 bg-blue-50 px-2 py-0.5 rounded">{q.marks} Marks</span>
                                                                {q.negativeMarking && <span className="text-xs font-medium text-red-600 bg-red-50 px-2 py-0.5 rounded">Negative Marking</span>}
                                                            </div>
                                                        </div>
                                                    </div>
                                                    <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity absolute top-4 right-4">
                                                        <button onClick={() => openModal(q)} className="p-1.5 text-gray-500 hover:text-blue-600 hover:bg-blue-50 rounded"><FileSignature className="w-4 h-4" /></button>
                                                        <button onClick={() => deleteQuestion(q.id)} className="p-1.5 text-gray-500 hover:text-red-600 hover:bg-red-50 rounded"><Trash2 className="w-4 h-4" /></button>
                                                    </div>
                                                </div>
                                                <div className="mt-4 pl-9 grid grid-cols-1 sm:grid-cols-2 gap-2">
                                                    {q.options.map((opt, idx) => (
                                                        <div key={idx} className={`text-sm px-3 py-1.5 rounded border border-transparent flex items-center ${q.correct.includes(idx) ? 'bg-green-50 text-green-700 border-green-200' : 'text-gray-500'}`}>
                                                            {q.correct.includes(idx) && <CheckCircle2 className="w-3 h-3 mr-2 text-green-600" />}
                                                            {opt}
                                                        </div>
                                                    ))}
                                                </div>
                                            </div>
                                        ))
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>

                </div>
            </div>

            {/* Render Modal */}
            {isModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-gray-900/40 backdrop-blur-sm p-4 sm:p-6">
                    <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col animate-scale-in">
                        <div className="flex items-center justify-between p-5 border-b border-gray-100">
                            <h3 className="text-xl font-bold text-gray-900">{editingId ? 'Edit Question' : 'Add New Question'}</h3>
                            <button onClick={() => setIsModalOpen(false)} className="text-gray-400 hover:text-gray-900 p-1 rounded-full hover:bg-gray-100 transition-colors"><X className="w-6 h-6" /></button>
                        </div>

                        <div className="p-6 overflow-y-auto flex-1 space-y-6">

                            {/* Question Text */}
                            <div>
                                <label className="block mb-2 text-sm font-semibold text-gray-700">Question Text</label>
                                <textarea
                                    value={qText}
                                    onChange={e => setQText(e.target.value)}
                                    rows={3}
                                    className="w-full bg-white border border-gray-300 text-gray-900 text-sm rounded-lg focus:ring-blue-500 focus:border-blue-500 p-3 placeholder-gray-400"
                                    placeholder="Enter your question here..."
                                    autoFocus
                                />
                            </div>

                            {/* Settings Row */}
                            <div className="grid grid-cols-3 gap-4">
                                <div>
                                    <label className="block mb-2 text-sm font-semibold text-gray-700">Marks</label>
                                    <input type="number" min="0.5" step="0.5" value={qMarks} onChange={e => setQMarks(Number(e.target.value))} className="w-full border border-gray-300 rounded-lg p-2.5 text-sm" />
                                </div>
                                <div className="col-span-2">
                                    <label className="block mb-2 text-sm font-semibold text-gray-700">Question Type</label>
                                    <div className="flex bg-gray-100 p-1 rounded-lg">
                                        <button
                                            onClick={() => setQType('mcq_single')}
                                            className={`flex-1 text-sm font-medium py-1.5 rounded-md transition-all ${qType === 'mcq_single' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}
                                        >
                                            Single Correct
                                        </button>
                                        <button
                                            onClick={() => setQType('mcq_multiple')}
                                            className={`flex-1 text-sm font-medium py-1.5 rounded-md transition-all ${qType === 'mcq_multiple' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}
                                        >
                                            Multi Correct
                                        </button>
                                    </div>
                                </div>
                            </div>

                            <div className="flex items-center">
                                <label className="inline-flex items-center cursor-pointer">
                                    <input type="checkbox" checked={qNegative} onChange={e => setQNegative(e.target.checked)} className="sr-only peer" />
                                    <div className="relative w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-red-100 rounded-full peer peer-checked:after:translate-x-full rtl:peer-checked:after:-translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:start-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-red-500"></div>
                                    <span className="ms-3 text-sm font-medium text-gray-700">Enable Negative Marking</span>
                                </label>
                            </div>

                            <div className="border-t border-gray-100 pt-6">
                                <label className="block mb-4 text-sm font-semibold text-gray-700">
                                    Options
                                    <span className="ml-2 font-normal text-gray-400 text-xs">(Click circle/box to mark correct)</span>
                                </label>
                                <div className="space-y-3">
                                    {options.map((opt, i) => (
                                        <div key={i} className="flex items-center gap-3 animate-fade-in-up">
                                            <button
                                                onClick={() => toggleCorrectOption(i)}
                                                className={`flex-shrink-0 w-6 h-6 rounded flex items-center justify-center transition-all ${correctIndices.includes(i)
                                                    ? 'bg-blue-600 text-white'
                                                    : 'bg-white border-2 border-gray-300 text-transparent hover:border-gray-400'
                                                    } ${qType === 'mcq_multiple' ? 'rounded-md' : 'rounded-full'}`}
                                            >
                                                {correctIndices.includes(i) && <Check className="w-3.5 h-3.5" />}
                                            </button>

                                            <div className="flex-1 relative group">
                                                <input
                                                    type="text"
                                                    value={opt}
                                                    onChange={(e) => handleOptionChange(i, e.target.value)}
                                                    className={`block w-full p-2.5 pl-4 text-sm border rounded-lg focus:ring-blue-500 focus:border-blue-500 transition-colors ${correctIndices.includes(i) ? 'border-blue-500 bg-blue-50/50' : 'border-gray-200 bg-gray-50 hover:bg-white focus:bg-white'
                                                        }`}
                                                    placeholder={`Option ${i + 1}`}
                                                />
                                                <button onClick={() => removeOptionField(i)} className="absolute right-2 top-2.5 text-gray-300 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity">
                                                    <X className="w-4 h-4" />
                                                </button>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                                <button onClick={addOptionField} className="mt-4 flex items-center text-sm font-medium text-blue-600 hover:text-blue-700">
                                    <Plus className="w-4 h-4 mr-1" /> Add Another Option
                                </button>
                            </div>

                        </div>

                        <div className="p-5 border-t border-gray-100 flex justify-end gap-3 bg-gray-50 rounded-b-2xl">
                            <button onClick={() => setIsModalOpen(false)} className="px-5 py-2.5 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 focus:ring-4 focus:ring-gray-100">
                                Cancel
                            </button>
                            <button onClick={saveQuestion} className="px-5 py-2.5 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 focus:ring-4 focus:ring-blue-200">
                                {editingId ? 'Update Question' : 'Add Question'}
                            </button>
                        </div>
                    </div>
                </div>
            )}
            {/* AI Input Modal */}
            {showAiModal && (
                <div className="fixed inset-0 z-[70] flex items-center justify-center bg-gray-900/50 backdrop-blur-sm p-4 animate-fade-in">
                    <div className="bg-white rounded-xl shadow-2xl w-full max-w-md p-6 animate-scale-in">
                        <div className="flex justify-between items-center mb-4">
                            <h3 className="text-lg font-bold text-gray-900 flex items-center">
                                <Sparkles className="w-5 h-5 mr-2 text-purple-600" /> AI Magic Fill
                            </h3>
                            <button onClick={() => setShowAiModal(false)}><X className="w-5 h-5 text-gray-400 hover:text-gray-900" /></button>
                        </div>
                        <p className="text-sm text-gray-500 mb-4">
                            Enter a topic (e.g., "World War II", "Quantum Physics", "React Hooks") and our local AI model will generate questions for you.
                        </p>
                        <input
                            type="text"
                            className="w-full border border-gray-300 rounded-lg p-3 text-sm focus:ring-purple-500 focus:border-purple-500 mb-4"
                            placeholder="Type a topic..."
                            value={aiTopic}
                            onChange={(e) => setAiTopic(e.target.value)}
                            onKeyDown={(e) => e.key === 'Enter' && handleMagicGenerate()}
                            autoFocus
                        />
                        <button
                            onClick={handleMagicGenerate}
                            className="w-full bg-purple-600 hover:bg-purple-700 text-white font-medium py-2.5 rounded-lg transition-colors flex justify-center items-center"
                        >
                            Generate Questions
                        </button>
                    </div>
                </div>
            )}

            {/* AI Loading Overlay */}
            {isAiGenerating && (
                <div className="fixed inset-0 z-[80] flex flex-col items-center justify-center bg-black/80 backdrop-blur-md text-white animate-fade-in">
                    <div className="relative">
                        <div className="absolute inset-0 bg-purple-500 blur-xl opacity-20 rounded-full animate-pulse"></div>
                        <Loader2 className="w-16 h-16 animate-spin text-purple-400 relative z-10" />
                    </div>
                    <h2 className="text-2xl font-bold mt-6 mb-2">Generating Questions...</h2>
                    <p className="text-gray-300 text-center max-w-md">
                        Downloading model weights (first run only) or processing your request. <br />This runs entirely in your browser!
                    </p>
                </div>
            )}
        </div>
    );
}
