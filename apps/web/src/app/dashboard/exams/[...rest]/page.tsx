import { notFound } from "next/navigation";
import ExamReport from "@/components/ExamReport";
import ExamRunner from "@/components/ExamRunner";

export default async function TeacherExamDeepPage({
  params,
}: {
  params: Promise<{ rest: string[] }>;
}) {
  const { rest } = await params;
  if (rest.length !== 2) notFound();

  const [kind, id] = rest;
  if (kind === "attempt") return <ExamRunner attemptId={id} role="teacher" />;
  if (kind === "report") return <ExamReport attemptId={id} role="teacher" />;
  notFound();
}
