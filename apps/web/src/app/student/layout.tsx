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
    href: "/student/home",
    label: "Anasayfa",
    icon: "🏠",
    isActive: (p) =>
      p.startsWith("/student/home") || p.startsWith("/student/subjects"),
  },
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
  {
    href: "/student/exams",
    label: "BİLSEM Deneme Sınavları",
    icon: "🎓",
    isActive: (p) => p.startsWith("/student/exams"),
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
        router.push("/login");
        return;
      }

      const res = await fetch(`${API_URL}/api/auth/me`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (res.status === 401) {
        localStorage.removeItem("token");
        router.push("/login");
        return;
      }
      if (!res.ok) return;

      const data = await res.json();

      if (data.role !== "STUDENT") {
        router.replace("/dashboard/home");
        return;
      }

      // eslint-disable-next-line react-hooks/set-state-in-effect
      setUser({
        name: data.name,
        email: data.email ?? (data.studentKey ? `Kod: ${data.studentKey}` : ""),
      });
    }

    fetchUser();
  }, [router]);

  function handleLogout() {
    localStorage.removeItem("token");
    router.push("/login");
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
