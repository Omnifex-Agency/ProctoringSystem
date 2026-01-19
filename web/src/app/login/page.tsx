'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ShieldCheck, Key, Copy, Mail, Lock, User, Briefcase, ChevronDown, ArrowLeft } from 'lucide-react';
import { auth, db } from '@/lib/firebase';
import {
    signInWithEmailAndPassword,
    createUserWithEmailAndPassword,
    sendEmailVerification,
    signInWithPopup,
    GoogleAuthProvider,
    sendPasswordResetEmail,
    signOut,
    User as FirebaseUser
} from 'firebase/auth';
import { doc, getDoc, setDoc } from 'firebase/firestore';

export default function LoginPage() {
    const [isRegistering, setIsRegistering] = useState(false);
    const router = useRouter();

    const handleUserRedirection = async (user: FirebaseUser) => {
        try {
            if (user.email === "mmanoorkar9@gmail.com") {
                localStorage.setItem("loggedUser", JSON.stringify({ uid: user.uid, email: user.email, role: "admin" }));
                router.push("/admin");
                return;
            }

            const snap = await getDoc(doc(db, "users", user.uid));
            if (!snap.exists()) throw new Error("No profile found in database.");

            const data = snap.data();
            const { role, approved, username } = data;

            if (!approved) {
                alert("Your account is pending admin approval.");
                await signOut(auth);
                return;
            }

            const userInfo = { uid: user.uid, email: user.email, role, username };
            localStorage.setItem("loggedUser", JSON.stringify(userInfo));

            if (role === "teacher") {
                router.push("/dashboard/professor");
            } else if (role === "student") {
                router.push("/dashboard/student");
            } else {
                alert("Unknown role.");
            }
        } catch (err: any) {
            alert("Error during redirection: " + err.message);
        }
    };

    const handleLogin = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        const form = e.currentTarget;
        const email = (form.elements.namedItem('email') as HTMLInputElement).value;
        const password = (form.elements.namedItem('password') as HTMLInputElement).value;

        try {
            const cred = await signInWithEmailAndPassword(auth, email, password);
            // Email verification check removed for easier demo access
            // if (!cred.user.emailVerified) {
            //     alert("Please verify your email before logging in.");
            //     await signOut(auth);
            //     return;
            // }
            await handleUserRedirection(cred.user);
        } catch (err: any) {
            alert("Login failed: " + err.message);
        }
    };

    const handleRegister = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        const form = e.currentTarget;
        const email = (form.elements.namedItem('regEmail') as HTMLInputElement).value;
        const password = (form.elements.namedItem('regPassword') as HTMLInputElement).value;
        const username = (form.elements.namedItem('regUsername') as HTMLInputElement).value;
        const role = (form.elements.namedItem('regRole') as HTMLSelectElement).value;

        try {
            const cred = await createUserWithEmailAndPassword(auth, email, password);

            await setDoc(doc(db, "users", cred.user.uid), {
                username,
                email,
                role,
                approved: role === "teacher" ? false : true,
                createdAt: new Date(),
                emailVerified: false,
            });

            await sendEmailVerification(cred.user);

            alert(role === "teacher"
                ? "Registered! Verify email and await admin approval."
                : "Registered! Verify your email to log in.");

            await signOut(auth);
            setIsRegistering(false);
        } catch (err: any) {
            alert(err.message);
        }
    };

    const handleGoogleLogin = async () => {
        try {
            const provider = new GoogleAuthProvider();
            const result = await signInWithPopup(auth, provider);
            const user = result.user;

            const userDocRef = doc(db, "users", user.uid);
            const userSnap = await getDoc(userDocRef);

            if (!userSnap.exists()) {
                await setDoc(userDocRef, {
                    username: user.displayName,
                    email: user.email,
                    role: "student",
                    approved: true,
                    createdAt: new Date(),
                    emailVerified: true
                });
            }
            await handleUserRedirection(user);
        } catch (err: any) {
            alert("Google Sign-In Error: " + err.message);
        }
    };

    const handleResetPassword = async () => {
        const email = prompt("Please enter your email address to reset password:");
        if (email) {
            try {
                await sendPasswordResetEmail(auth, email);
                alert("Password reset email sent! Check your inbox.");
            } catch (error: any) {
                alert("Error: " + error.message);
            }
        }
    };

    return (
        <div className="bg-gray-100 min-h-screen flex items-center justify-center p-4 relative font-sans text-gray-900">
            <Link href="/" className="absolute top-6 left-6 inline-flex items-center text-sm font-medium text-gray-500 hover:text-black transition-colors bg-white/80 backdrop-blur px-4 py-2 rounded-full shadow-sm hover:shadow-md border border-gray-200 z-50">
                <ArrowLeft className="w-4 h-4 mr-2" />
                Back to Home
            </Link>

            <div className="flex flex-col md:flex-row w-full max-w-4xl bg-white rounded-2xl shadow-2xl overflow-hidden h-[600px]">
                {/* Left Side: Branding & Demo Credentials */}
                <div className="w-full md:w-5/12 bg-gray-900 text-white p-8 flex flex-col justify-between relative">
                    <div className="absolute inset-0 opacity-10 pointer-events-none">
                        <svg className="w-full h-full" viewBox="0 0 100 100" preserveAspectRatio="none">
                            <path d="M0 100 C 20 0 50 0 100 100 Z" fill="white" />
                        </svg>
                    </div>
                    <div className="relative z-10">
                        <div className="inline-flex items-center space-x-3 mb-4">
                            <div className="bg-white text-black p-2 rounded-lg">
                                <ShieldCheck className="w-6 h-6" />
                            </div>
                            <span className="text-2xl font-bold tracking-tight">Proctor</span>
                        </div>
                        <p className="text-gray-400 text-sm leading-relaxed">
                            Secure, AI-powered proctoring for online assessments.
                        </p>
                    </div>

                    <div className="relative z-10 bg-gray-800/50 backdrop-blur-sm border border-gray-700 rounded-xl p-5 shadow-lg">
                        <div className="flex items-center gap-3 mb-3">
                            <div className="p-1.5 bg-blue-500/10 rounded-md">
                                <Key className="w-4 h-4 text-blue-400" />
                            </div>
                            <div><h3 className="font-bold text-white text-sm">Demo Access</h3></div>
                        </div>
                        <div className="space-y-4 text-xs">
                            <div className="space-y-1.5">
                                <p className="font-semibold text-gray-500 uppercase tracking-wider text-[10px]">Student Role</p>
                                <button onClick={() => navigator.clipboard.writeText('studentid@gmail.com')} className="w-full flex items-center justify-between p-2 bg-gray-800 rounded border border-gray-700 hover:border-blue-500 hover:bg-gray-750 transition-all group text-left">
                                    <span className="truncate text-gray-300 group-hover:text-white">studentid@gmail.com</span>
                                    <Copy className="w-3 h-3 text-gray-500 group-hover:text-blue-400" />
                                </button>
                                <button onClick={() => navigator.clipboard.writeText('student@123')} className="w-full flex items-center justify-between p-2 bg-gray-800 rounded border border-gray-700 hover:border-blue-500 hover:bg-gray-750 transition-all group text-left">
                                    <span className="text-gray-300 group-hover:text-white">student@123</span>
                                    <Copy className="w-3 h-3 text-gray-500 group-hover:text-blue-400" />
                                </button>
                            </div>
                            {/* Prof Role */}
                            <div className="space-y-1.5">
                                <p className="font-semibold text-gray-500 uppercase tracking-wider text-[10px]">Professor Role</p>
                                <button onClick={() => navigator.clipboard.writeText('professorid@gmail.com')} className="w-full flex items-center justify-between p-2 bg-gray-800 rounded border border-gray-700 hover:border-blue-500 hover:bg-gray-750 transition-all group text-left">
                                    <span className="truncate text-gray-300 group-hover:text-white">professorid@gmail.com</span>
                                    <Copy className="w-3 h-3 text-gray-500 group-hover:text-blue-400" />
                                </button>
                                <button onClick={() => navigator.clipboard.writeText('professor@123')} className="w-full flex items-center justify-between p-2 bg-gray-800 rounded border border-gray-700 hover:border-blue-500 hover:bg-gray-750 transition-all group text-left">
                                    <span className="text-gray-300 group-hover:text-white">professor@123</span>
                                    <Copy className="w-3 h-3 text-gray-500 group-hover:text-blue-400" />
                                </button>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Right Side: Login / Register Form */}
                <div className="w-full md:w-7/12 bg-white p-8 md:p-12 overflow-y-auto">
                    {!isRegistering ? (
                        <div className="h-full flex flex-col justify-center">
                            <div className="mb-8">
                                <h2 className="text-2xl font-bold text-gray-900">Welcome back</h2>
                                <p className="text-gray-500 text-sm mt-1">Enter your account details to continue</p>
                            </div>
                            <form onSubmit={handleLogin} className="space-y-5">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1.5">Email address</label>
                                    <div className="relative">
                                        <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-gray-400"><Mail className="w-4 h-4" /></span>
                                        <input type="email" name="email" required className="w-full pl-9 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-lg focus:ring-2 focus:ring-black focus:border-black outline-none transition-all placeholder-gray-400 text-sm text-gray-900" placeholder="name@company.com" />
                                    </div>
                                </div>
                                <div>
                                    <div className="flex items-center justify-between mb-1.5">
                                        <label className="block text-sm font-medium text-gray-700">Password</label>
                                        <button type="button" onClick={handleResetPassword} className="text-xs font-medium text-gray-600 hover:text-black hover:underline">Forgot password?</button>
                                    </div>
                                    <div className="relative">
                                        <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-gray-400"><Lock className="w-4 h-4" /></span>
                                        <input type="password" name="password" required className="w-full pl-9 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-lg focus:ring-2 focus:ring-black focus:border-black outline-none transition-all placeholder-gray-400 text-sm text-gray-900" placeholder="••••••••" />
                                    </div>
                                </div>
                                <button type="submit" className="w-full flex justify-center py-3 px-4 border border-transparent rounded-lg shadow-md text-sm font-semibold text-white bg-black hover:bg-gray-800 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-gray-900 transition-all">Sign In</button>
                                <button type="button" onClick={handleGoogleLogin} className="w-full flex items-center justify-center gap-3 px-4 py-3 border border-gray-200 rounded-lg bg-white text-sm font-medium text-gray-700 hover:bg-gray-50 hover:border-gray-300 transition-all mt-4">
                                    <img src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg" alt="Google" className="w-4 h-4" />
                                    Sign in with Google
                                </button>
                            </form>
                            <p className="mt-8 text-center text-sm text-gray-600">
                                Don't have an account?
                                <button onClick={() => setIsRegistering(true)} className="font-semibold text-black hover:underline ml-1">Create an account</button>
                            </p>
                        </div>
                    ) : (
                        <div className="h-full flex flex-col justify-center">
                            <div className="mb-8">
                                <h2 className="text-2xl font-bold text-gray-900">Create account</h2>
                                <p className="text-gray-500 text-sm mt-1">Start your proctoring journey today</p>
                            </div>
                            <form onSubmit={handleRegister} className="space-y-4">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1.5">Full Name</label>
                                    <div className="relative">
                                        <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-gray-400"><User className="w-4 h-4" /></span>
                                        <input type="text" name="regUsername" required className="w-full pl-9 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-lg focus:ring-2 focus:ring-black focus:border-black outline-none transition-all placeholder-gray-400 text-sm text-gray-900" placeholder="John Doe" />
                                    </div>
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1.5">Email address</label>
                                    <div className="relative">
                                        <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-gray-400"><Mail className="w-4 h-4" /></span>
                                        <input type="email" name="regEmail" required className="w-full pl-9 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-lg focus:ring-2 focus:ring-black focus:border-black outline-none transition-all placeholder-gray-400 text-sm text-gray-900" placeholder="name@company.com" />
                                    </div>
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1.5">Password</label>
                                    <div className="relative">
                                        <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-gray-400"><Lock className="w-4 h-4" /></span>
                                        <input type="password" name="regPassword" required className="w-full pl-9 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-lg focus:ring-2 focus:ring-black focus:border-black outline-none transition-all placeholder-gray-400 text-sm text-gray-900" placeholder="Create a strong password" />
                                    </div>
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1.5">I am a...</label>
                                    <div className="relative">
                                        <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-gray-400"><Briefcase className="w-4 h-4" /></span>
                                        <select name="regRole" required className="w-full pl-9 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-lg focus:ring-2 focus:ring-black focus:border-black outline-none transition-all appearance-none text-sm text-gray-900">
                                            <option value="" disabled selected>Select Role</option>
                                            <option value="student">Student</option>
                                            <option value="teacher">Educator / Teacher</option>
                                        </select>
                                        <span className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none text-gray-400"><ChevronDown className="w-4 h-4" /></span>
                                    </div>
                                </div>
                                <button type="submit" className="w-full flex justify-center py-3 px-4 border border-transparent rounded-lg shadow-md text-sm font-semibold text-white bg-black hover:bg-gray-800 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-gray-900 transition-all mt-2">Create Account</button>
                            </form>
                            <p className="mt-8 text-center text-sm text-gray-600">
                                Already have an account?
                                <button onClick={() => setIsRegistering(false)} className="font-semibold text-black hover:underline ml-1">Log in</button>
                            </p>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
