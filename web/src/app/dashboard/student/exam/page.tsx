import { redirect } from 'next/navigation';

export default function ExamRedirectPage() {
    redirect('/dashboard/student/exams');
}
