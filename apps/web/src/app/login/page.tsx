import AuthScreen from "@/components/AuthScreen";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ role?: string; mode?: string }>;
}) {
  const { role, mode } = await searchParams;

  const initialRole =
    role === "student" ? "student" : role === "teacher" ? "teacher" : null;

  return (
    <AuthScreen
      initialRole={initialRole}
      initialMode={mode === "register" ? "register" : "login"}
    />
  );
}
