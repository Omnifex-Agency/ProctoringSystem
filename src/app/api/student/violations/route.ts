import { NextRequest, NextResponse } from 'next/server';
import * as admin from 'firebase-admin';
import { getStudentViolations } from '@/lib/db-admin'; // The function I just added
// Import side-effects to ensure initializers run if imported differently
import '@/lib/firebase-admin';

export async function GET(request: NextRequest) {
    const authHeader = request.headers.get('Authorization');
    if (!authHeader?.startsWith('Bearer ')) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const token = authHeader.split('Bearer ')[1];

    try {
        // If Admin is not initialized (no credentials in env), we cannot verify token.
        // In local dev without keys, we might want to bypass or mock?
        // For now, let's gracefully fail if not initialized.
        if (!admin.apps.length) {
            console.warn("Firebase Admin not initialized in API. Returning empty violation list (MOCK MODE).");
            return NextResponse.json({ violations: [] });
        }

        const decodedToken = await admin.auth().verifyIdToken(token);
        const email = decodedToken.email;

        if (!email) {
            return NextResponse.json({ error: 'Token missing email' }, { status: 400 });
        }

        const violations = await getStudentViolations(email);
        return NextResponse.json({ violations });

    } catch (error) {
        console.error("API Violation Fetch Error:", error);
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
    }
}
