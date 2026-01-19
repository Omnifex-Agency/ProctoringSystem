import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

export function middleware(request: NextRequest) {
    // Simple path-based logging for now
    // In a real implementation with Firebase Client SDK, actual token validation 
    // often happens on the client, or cookies must be synced.
    // This middleware currently serves as a placeholder for route guarding 
    // patterns you might want to implement (e.g. standardizing headers).

    return NextResponse.next();
}

export const config = {
    matcher: '/dashboard/:path*',
};
