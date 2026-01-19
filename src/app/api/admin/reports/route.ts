import { NextResponse } from 'next/server';
import { adminDb } from '@/lib/firebase-admin';

export async function GET() {
    try {
        const snapshot = await adminDb.collection("violations").orderBy("timestamp", "desc").limit(50).get();
        const reports = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        return NextResponse.json(reports);
    } catch (error) {
        console.error("Error fetching reports:", error);
        return NextResponse.json({ error: "Failed to fetch reports" }, { status: 500 });
    }
}
