import 'server-only';
import { adminDb } from '@/lib/firebase-admin';

export async function getStudentDashboardData() {
    const now = new Date();

    // 1. Fetch Exams (Optimized query: Only active exams)
    // Note: Firestore comparisons on date strings can be tricky if formats vary, 
    // but ISO strings sort lexicographically correct.
    const examsSnap = await adminDb.collection('exams').get();

    const upcomingExams: any[] = [];
    const activeExamIds: string[] = [];

    examsSnap.docs.forEach((doc: any) => {
        const data = doc.data();
        if (data.startDateTime) {
            const start = new Date(data.startDateTime);
            if (start > now) {
                upcomingExams.push({
                    id: doc.id,
                    testName: data.testName,
                    startDateTime: data.startDateTime,
                    // Non-serializable Date object strictly for sorting, removed later
                    _dateObj: start
                });
            }
        }
        activeExamIds.push(doc.id);
    });

    // Sort by date ASC
    upcomingExams.sort((a, b) => a._dateObj.getTime() - b._dateObj.getTime());

    // Clean up non-serializable properties
    const serializableSchedule = upcomingExams.map(({ _dateObj, ...rest }) => rest).slice(0, 3);

    return {
        schedule: serializableSchedule,
        upcomingCount: upcomingExams.length
    };
}

export async function getAdminUsers() {
    const usersSnap = await adminDb.collection('users').orderBy('createdAt', 'desc').get();
    // Serialize Firestore Timestamps if necessary, but plain objects usually fine if no custom types
    return usersSnap.docs.map((doc: any) => {
        const d = doc.data();
        // Convert Timestamp objects to dates/strings to avoid serialization issues
        return {
            id: doc.id,
            ...d,
            createdAt: d.createdAt?.toDate?.()?.toISOString() || d.createdAt
        };
    });
}

export async function getAdminExams() {
    const examsSnap = await adminDb.collection('exams').orderBy('startDateTime', 'desc').get();
    return examsSnap.docs.map((doc: any) => ({ id: doc.id, ...doc.data() }));
}

export async function getAdminFeedbacks() {
    // Check if collection exists first or handle empty
    const feedSnap = await adminDb.collection('feedbacks').orderBy('createdAt', 'desc').get();
    return feedSnap.docs.map((doc: any) => ({
        id: doc.id,
        ...doc.data(),
        createdAt: doc.data().createdAt?.toDate?.()?.toISOString() || doc.data().createdAt
    }));
}

export async function getStudentViolations(userEmail: string) {
    // Note: Ideally use Collection Group Query. For now, we iterate exams (Legacy Struct).
    // Using Promise.all for parallelism.
    try {
        const examsSnap = await adminDb.collection('exams').get();
        if (examsSnap.empty) return [];

        const violationsPromises = examsSnap.docs.map(async (examDoc: any) => {
            // Note: In Mock DB, this nested collection get might return empty if not mocked specifically
            // But for real DB it works.
            const vSnap = await adminDb.collection(`exams/${examDoc.id}/violations`)
                .where('studentEmail', '==', userEmail)
                .get();

            return vSnap.docs.map((v: any) => ({
                id: v.id,
                examId: examDoc.id,
                examTitle: examDoc.data().testName || 'Unknown Exam',
                ...v.data()
            }));
        });

        const results = await Promise.all(violationsPromises);
        // Flatten array
        const allViolations = results.flat();

        // Sort desc
        allViolations.sort((a: any, b: any) => new Date(b.detectedAt).getTime() - new Date(a.detectedAt).getTime());

        return allViolations;
    } catch (e) {
        console.error("Error fetching violations:", e);
        return [];
    }
}
