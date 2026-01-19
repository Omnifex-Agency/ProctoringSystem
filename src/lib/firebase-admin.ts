import * as admin from 'firebase-admin';

function formatPrivateKey(key: string) {
    return key.replace(/\\n/g, '\n');
}

function init() {
    if (!admin.apps.length) {
        if (process.env.FIREBASE_PROJECT_ID && process.env.FIREBASE_CLIENT_EMAIL && process.env.FIREBASE_PRIVATE_KEY) {
            try {
                admin.initializeApp({
                    credential: admin.credential.cert({
                        projectId: process.env.FIREBASE_PROJECT_ID,
                        clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
                        privateKey: formatPrivateKey(process.env.FIREBASE_PRIVATE_KEY),
                    }),
                });
                console.log("✅ Firebase Admin Initialized");
            } catch (error) {
                console.error("❌ Firebase Admin Init Error:", error);
            }
        }
    }
}

// Attempt init on load
init();

// Lazy Firestore Proxy
// This prevents module-level crashes if init fails. 
// It guarantees we only access admin.firestore() when a request is actually made.
const dbProxy = new Proxy({} as admin.firestore.Firestore, {
    get: (_target, prop) => {
        if (!admin.apps.length) {
            // Re-try init just in case env vars were loaded late (rare but possible in some dev setups)
            init();
            if (!admin.apps.length) {
                throw new Error("🔥 FIREBASE ADMIN NOT INITIALIZED. Missing 'FIREBASE_PRIVATE_KEY' in .env.local. Cannot access Firestore.");
            }
        }

        const db = admin.firestore();
        // @ts-ignore
        const value = db[prop as keyof admin.firestore.Firestore];

        if (typeof value === 'function') {
            return value.bind(db);
        }
        return value;
    }
});

export const adminDb = dbProxy;
