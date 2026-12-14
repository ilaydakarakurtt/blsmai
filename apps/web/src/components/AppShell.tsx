"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

export interface NavChild {
  href: string;
  label: string;
  icon: string;
  isActive: (pathname: string) => boolean;
}

export interface NavItem {
  href: string;
  label: string;
  icon: string;
  isActive: (pathname: string) => boolean;
  children?: NavChild[]; // doluysa bu öğe açılıp kapanan bir grup olur
}

interface AppShellProps {
  roleLabel: string;
  user: { name: string; email: string } | null;
  navItems: NavItem[];
  onLogout: () => void;
  children: React.ReactNode;
}

function Brand() {
  return (
    <div className="flex items-center gap-3">
      <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-linear-to-br from-violet-500 to-fuchsia-500 text-2xl shadow-md shadow-violet-300/50">
        🚀
      </div>
      <div className="leading-tight">
        <p className="text-xl font-extrabold text-violet-700">Bilsem Pusula</p>
        <p className="text-xs font-semibold text-violet-400">Eğlenerek öğren</p>
      </div>
    </div>
  );
}

export default function AppShell({
  roleLabel,
  user,
  navItems,
  onLogout,
  children,
}: AppShellProps) {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({});

  const initial = (user?.name ?? "?").trim().charAt(0).toUpperCase() || "?";

  const panel = (
    <div className="flex h-full flex-col justify-between gap-6">
      <div className="space-y-6">
        <div className="hidden md:block">
          <Brand />
        </div>

        <div className="flex items-center gap-3 rounded-2xl bg-violet-50 p-3">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-linear-to-br from-amber-300 to-orange-400 text-xl font-extrabold text-white shadow">
            {initial}
          </div>
          <div className="min-w-0">
            <p className="truncate font-bold text-violet-900">
              {user?.name ?? "..."}
            </p>
            <p className="truncate text-xs text-violet-500">
              {user?.email ?? ""}
            </p>
            <span className="mt-1 inline-block rounded-full bg-white px-2 py-0.5 text-[11px] font-bold text-violet-600">
              {roleLabel}
            </span>
          </div>
        </div>

        <nav className="space-y-2">
          {navItems.map((item) => {
            const active = item.isActive(pathname);

            // Açılıp kapanan grup (örn. Dersler)
            if (item.children && item.children.length > 0) {
              const open = openGroups[item.href] ?? active;
              return (
                <div key={item.href}>
                  <button
                    type="button"
                    onClick={() =>
                      setOpenGroups({ ...openGroups, [item.href]: !open })
                    }
                    aria-expanded={open}
                    className={`flex w-full items-center gap-3 rounded-2xl px-4 py-3 text-sm font-bold transition active:scale-95 ${
                      active
                        ? "bg-violet-100 text-violet-800"
                        : "text-violet-800 hover:bg-violet-100"
                    }`}
                  >
                    <span className="text-xl">{item.icon}</span>
                    <span className="flex-1 text-left">{item.label}</span>
                    <span
                      className={`text-xs transition-transform ${
                        open ? "rotate-180" : ""
                      }`}
                    >
                      ▾
                    </span>
                  </button>

                  {open && (
                    <div className="ml-4 mt-1 space-y-1 border-l-2 border-violet-100 pl-3">
                      {item.children.map((child) => {
                        const childActive = child.isActive(pathname);
                        return (
                          <Link
                            key={child.href}
                            href={child.href}
                            onClick={() => setMenuOpen(false)}
                            className={`flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-bold transition active:scale-95 ${
                              childActive
                                ? "bg-violet-600 text-white shadow-md shadow-violet-300/60"
                                : "text-violet-700 hover:bg-violet-50"
                            }`}
                          >
                            <span className="text-lg">{child.icon}</span>
                            {child.label}
                          </Link>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            }

            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMenuOpen(false)}
                className={`flex items-center gap-3 rounded-2xl px-4 py-3 text-sm font-bold transition active:scale-95 ${
                  active
                    ? "bg-violet-600 text-white shadow-lg shadow-violet-300/60"
                    : "text-violet-800 hover:bg-violet-100"
                }`}
              >
                <span className="text-xl">{item.icon}</span>
                {item.label}
              </Link>
            );
          })}
        </nav>
      </div>

      <button
        onClick={onLogout}
        className="flex items-center gap-3 rounded-2xl px-4 py-3 text-sm font-bold text-rose-500 transition hover:bg-rose-50 active:scale-95"
      >
        <span className="text-xl">🚪</span>
        Çıkış Yap
      </button>
    </div>
  );

  return (
    <div className="min-h-screen bg-linear-to-br from-violet-50 via-white to-sky-50 md:flex">
      {/* Mobil üst çubuk */}
      <header className="sticky top-0 z-30 border-b border-violet-100 bg-white/90 backdrop-blur md:hidden">
        <div className="flex items-center justify-between px-4 py-3">
          <Brand />
          <button
            onClick={() => setMenuOpen(!menuOpen)}
            aria-label="Menüyü aç/kapat"
            className="rounded-xl bg-violet-100 px-3 py-2 text-xl text-violet-700 transition active:scale-95"
          >
            {menuOpen ? "✕" : "☰"}
          </button>
        </div>
        {menuOpen && (
          <div className="max-h-[80vh] overflow-y-auto border-t border-violet-100 p-4">
            {panel}
          </div>
        )}
      </header>

      {/* Masaüstü kenar menü */}
      <aside className="hidden border-r border-violet-100 bg-white p-5 md:sticky md:top-0 md:block md:h-screen md:w-72 md:shrink-0 md:overflow-y-auto">
        {panel}
      </aside>

      <main className="min-w-0 flex-1">{children}</main>
    </div>
  );
}
