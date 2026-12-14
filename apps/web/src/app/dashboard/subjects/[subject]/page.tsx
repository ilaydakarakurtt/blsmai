import { notFound } from "next/navigation";
import SubjectPage from "@/components/SubjectPage";
import { getSubject } from "@/lib/subjects";

export default async function TeacherSubjectPage({
  params,
}: {
  params: Promise<{ subject: string }>;
}) {
  const { subject } = await params;
  if (!getSubject(subject)) notFound();

  return <SubjectPage slug={subject} role="teacher" />;
}
