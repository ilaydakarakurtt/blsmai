import { notFound } from "next/navigation";
import GradeTopicsPage from "@/components/GradeTopicsPage";
import LessonView from "@/components/LessonView";
import { getSubject } from "@/lib/subjects";

export default async function TeacherSubjectDeepPage({
  params,
}: {
  params: Promise<{ subject: string; rest: string[] }>;
}) {
  const { subject, rest } = await params;
  if (!getSubject(subject)) notFound();

  const grade = Number(rest[0]);
  if (!Number.isInteger(grade) || grade < 1 || grade > 3 || rest.length > 2)
    notFound();

  if (rest.length === 1) {
    return <GradeTopicsPage slug={subject} grade={grade} role="teacher" />;
  }
  return (
    <LessonView slug={subject} grade={grade} topicId={rest[1]} role="teacher" />
  );
}
