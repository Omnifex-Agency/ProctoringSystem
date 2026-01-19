import * as admin from 'firebase-admin';

if (!admin.apps.length) {
    try {
        if (process.env.FIREBASE_PROJECT_ID && process.env.FIREBASE_CLIENT_EMAIL && process.env.FIREBASE_PRIVATE_KEY) {
            admin.initializeApp({
                credential: admin.credential.cert({
                    projectId: process.env.FIREBASE_PROJECT_ID,
                    clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
                    privateKey: process.env.FIREBASE_PRIVATE_KEY.replace(/\\n/g, '\n'),
                }),
            });
        } else {
            console.warn("⚠️ Firebase Admin Environment Variables missing. Using mock initialization for build.");
            // This prevents build crashes if vars are missing, but runtime operations will fail (expected)
            if (process.env.NODE_ENV === 'development' || process.env.NODE_ENV === 'test' || process.env.NEXT_PHASE === 'phase-production-build') {
                // Mock app for build purposes? 
                // Actually, it's safer to just NOT initialize and let the route throw 500 at runtime if called.
                // But we need to export something.
            }
        }
    } catch (error) {
        console.error('Firebase Admin initialization error', error);
    }
}

// Helper to get Firestore safely
export const adminDb = admin.apps.length ? admin.firestore() : {
    collection: () => ({
        add: async () => { throw new Error("Firebase Admin not initialized"); },
        get: async () => { throw new Error("Firebase Admin not initialized"); },
        orderBy: () => ({ limit: () => ({ get: async () => ({ docs: [] }) }), get: async () => ({ docs: [] }) }),
    })
} as any;
