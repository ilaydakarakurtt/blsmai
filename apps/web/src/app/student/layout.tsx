"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import AppShell from "@/components/AppShell";
import type { NavItem } from "@/components/AppShell";
import { API_URL } from "@/lib/api";

interface UserInfo {
  name: string;
  email: string;
}

const navItems: NavItem[] = [
  {
    href: "/student/classrooms",
    label: "Sınıflarım",
    icon: "🏫",
    isActive: (p) => p.startsWith("/student/classrooms"),
  },
  {
    href: "/student/assignments",
    label: "Ödevlerim",
    icon: "📝",
    isActive: (p) => p.startsWith("/student/assignments"),
  },
  {
    href: "/student/brain-exercises",
    label: "Beyin Egzersizleri",
    icon: "🧠",
    isActive: (p) => p.startsWith("/student/brain-exercises"),
  },
];

export default function StudentLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const [user, setUser] = useState<UserInfo | null>(null);

  useEffect(() => {
    async function fetchUser() {
      const token = localStorage.getItem("token");
      if (!token) {
        router.push("/student-login");
        return;
      }

      const res = await fetch(`${API_URL}/api/auth/me`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (res.status === 401) {
        localStorage.removeItem("token");
        router.push("/student-login");
        return;
      }
      if (!res.ok) return;

      const data = await res.json();

      if (data.role !== "STUDENT") {
        router.replace("/dashboard");
        return;
      }

      // eslint-disable-next-line react-hooks/set-state-in-effect
      setUser({ name: data.name, email: data.email });
    }

    fetchUser();
  }, [router]);

  function handleLogout() {
    localStorage.removeItem("token");
    router.push("/student-login");
  }

  return (
    <AppShell
      roleLabel="Öğrenci"
      user={user}
      navItems={navItems}
      onLogout={handleLogout}
    >
      {children}
    </AppShell>
  );
}
