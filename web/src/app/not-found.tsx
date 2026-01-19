'use client';

import Link from 'next/link';
import { Home, AlertTriangle } from 'lucide-react';

export default function NotFound() {
    return (
        <div className="flex flex-col items-center justify-center min-h-screen bg-gray-50 text-gray-900 px-4">
            <div className="bg-white p-8 md:p-12 rounded-2xl shadow-xl text-center max-w-lg w-full border border-gray-100">
                <div className="bg-red-50 w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-6">
                    <AlertTriangle className="w-10 h-10 text-red-500" />
                </div>
                <h1 className="text-6xl font-extrabold text-gray-900 mb-2">404</h1>
                <h2 className="text-2xl font-bold text-gray-800 mb-4">Page Not Found</h2>
                <p className="text-gray-500 mb-8 leading-relaxed">
                    The page you are looking for does not exist or has been moved.
                    Please check the URL or return to the homepage.
                </p>

                <Link
                    href="/"
                    className="inline-flex items-center justify-center px-6 py-3 text-base font-medium text-white bg-black rounded-xl hover:bg-gray-800 transition-all hover:scale-105 shadow-lg w-full sm:w-auto"
                >
                    <Home className="w-5 h-5 mr-2" />
                    Go to Homepage
                </Link>
            </div>

            <div className="mt-8 text-sm text-gray-400">
                &copy; {new Date().getFullYear()} Proctor System
            </div>
        </div>
    );
}
