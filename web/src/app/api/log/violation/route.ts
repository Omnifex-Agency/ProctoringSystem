import { NextResponse } from 'next/server';
import { adminDb } from '@/lib/firebase-admin';

export async function POST(request: Request) {
    try {
        const { studentId, violationType, timestamp, evidenceUrl } = await request.json();

        if (!studentId || !violationType) {
            return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
        }

        await adminDb.collection("violations").add({
            studentId,
            violationType,
            timestamp: timestamp || new Date().toISOString(),
            evidenceUrl: evidenceUrl || null,
            reviewed: false
        });

        console.log(`⚠️ Violation Logged: ${violationType} for ${studentId}`);
        return NextResponse.json({ message: "Violation logged successfully" }, { status: 200 });
    } catch (error) {
        console.error("Error logging violation:", error);
        return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
    }
}
