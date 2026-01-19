import { NextResponse } from 'next/server';
import { adminDb } from '@/lib/firebase-admin';

export async function POST(request: Request) {
    try {
        const { name, email, phone, message } = await request.json();

        if (!name || !email || !message) {
            return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
        }

        await adminDb.collection("messages").add({
            name,
            email,
            phone: phone || null,
            message,
            timestamp: new Date().toISOString(),
            read: false
        });

        console.log(`📩 New Contact Message from ${email}`);
        return NextResponse.json({ message: "Message sent successfully!" }, { status: 200 });
    } catch (error) {
        console.error("Error saving contact message:", error);
        return NextResponse.json({ error: "Failed to send message" }, { status: 500 });
    }
}
