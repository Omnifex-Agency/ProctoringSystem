import { NextResponse } from 'next/server';
import { adminDb } from '@/lib/firebase-admin';
import { getAuth } from 'firebase-admin/auth';
import { z } from 'zod';

// --- PILLAR 1: FORTRESS SECURITY (Schema Validation) ---
const ViolationSchema = z.object({
    studentId: z.string().min(1),
    examId: z.string().min(1),
    violationType: z.string(), // Allow extensible types like 'LOOKING_AWAY', 'SPEAKING'
    evidenceUrl: z.string().url().optional().nullable(),
    timestamp: z.string().datetime().optional(), // ISO string
    riskScore: z.number().optional(),
    riskBand: z.enum(['GREEN', 'AMBER', 'RED']).optional()
});

// --- PILLAR 1: RATE LIMITING (Simple In-Memory Pattern) ---
const rateLimit = new Map<string, number>();
const MAX_REQUESTS = 20; // 20 violations per minute per IP to handle bursts

export async function POST(request: Request) {
    try {
        // 1. IP Rate Limiting
        const ip = request.headers.get('x-forwarded-for') || 'unknown';
        const currentUsage = rateLimit.get(ip) || 0;
        if (currentUsage >= MAX_REQUESTS) {
            return NextResponse.json({ error: "Rate limit exceeded" }, { status: 429 });
        }
        rateLimit.set(ip, currentUsage + 1);

        // Clear limit after 1 min (rudimentary cleanup)
        if (currentUsage === 0) {
            setTimeout(() => rateLimit.delete(ip), 60 * 1000);
        }

        // 2. Auth Header Verification (The "Gatekeeper")
        const authHeader = request.headers.get('Authorization');
        if (!authHeader?.startsWith('Bearer ')) {
            return NextResponse.json({ error: "Unauthorized: Missing Token" }, { status: 401 });
        }
        const idToken = authHeader.split('Bearer ')[1];

        // Validate Token & Ownership
        let decodedToken;
        try {
            decodedToken = await getAuth().verifyIdToken(idToken);
        } catch (e) {
            console.error("Token verification failed:", e);
            return NextResponse.json({ error: "Forbidden: Invalid Token" }, { status: 403 });
        }

        const body = await request.json();

        // STICKY RULE: Student can only log violations for THEMSELVES
        if (body.studentId !== decodedToken.uid) {
            return NextResponse.json({ error: "Forbidden: Identity Mismatch" }, { status: 403 });
        }

        // 3. Schema Parsing (The "Filter")
        const parsedData = ViolationSchema.safeParse(body);
        if (!parsedData.success) {
            return NextResponse.json({ error: "Invalid Data", details: parsedData.error.flatten() }, { status: 400 });
        }

        const { studentId, examId, violationType, evidenceUrl, timestamp, riskScore, riskBand } = parsedData.data;

        // 4. DB Action (Optimized Write)
        // Store in a subcollection for better organization if possible, or root with examId index
        // Keeping root 'violations' for now but adding examId for queries
        await adminDb.collection(`exams/${examId}/violations`).add({
            studentId,
            examId,
            violationType,
            timestamp: timestamp || new Date().toISOString(),
            evidenceUrl: evidenceUrl || null,
            riskScore: riskScore || 0,
            riskBand: riskBand || 'GREEN',
            reviewed: false,
            metadata: {
                ip,
                severity: riskBand === 'RED' ? 'HIGH' : 'MEDIUM'
            }
        });

        console.log(`🛡️ Secure Log: ${violationType} by ${studentId}`);
        return NextResponse.json({ success: true }, { status: 201 });

    } catch (error: any) {
        console.error("Violation Log Error:", error);
        return NextResponse.json({ error: "Internal Service Error" }, { status: 500 });
    }
}
