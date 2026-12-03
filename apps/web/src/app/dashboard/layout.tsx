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
    href: "/dashboard",
    label: "Quizlerim",
    icon: "📚",
    isActive: (p) =>
      p === "/dashboard" ||
      (p.startsWith("/dashboard/") &&
        !p.startsWith("/dashboard/classrooms") &&
        !p.startsWith("/dashboard/assignments")),
  },
  {
    href: "/dashboard/classrooms",
    label: "Sınıflarım",
    icon: "🏫",
    isActive: (p) => p.startsWith("/dashboard/classrooms"),
  },
  {
    href: "/dashboard/assignments",
    label: "Verilen Ödevler",
    icon: "📝",
    isActive: (p) => p.startsWith("/dashboard/assignments"),
  },
];

export default function DashboardLayout({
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

      if (data.role === "STUDENT") {
        router.replace("/student/classrooms");
        return;
      }

      // eslint-disable-next-line react-hooks/set-state-in-effect
      setUser({ name: data.name, email: data.email });
    }

    fetchUser();
  }, [router]);

  function handleLogout() {
    localStorage.removeItem("token");
    router.push("/login");
  }

  return (
    <AppShell
      roleLabel="Öğretmen"
      user={user}
      navItems={navItems}
      onLogout={handleLogout}
    >
      {children}
    </AppShell>
  );
}
