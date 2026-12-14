"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AuthError, describeError, fetchCurriculum } from "@/lib/lessons";
import type { SubjectView } from "@/lib/lessons";

// Bir dersin sınıf/konu listesini backend'den çeker.
// Ders değişince (slug) eski veri gösterilmez, yeniden yükleniyor durumuna geçer.
export function useCurriculum(slug: string) {
  const router = useRouter();
  const [result, setResult] = useState<{
    slug: string;
    view?: SubjectView;
    error?: string;
  } | null>(null);

  const current = result?.slug === slug ? result : null;

  useEffect(() => {
    let cancelled = false;

    fetchCurriculum(slug)
      .then((view) => {
        if (!cancelled) setResult({ slug, view });
      })
      .catch((e: unknown) => {
        if (cancelled) return;
        if (e instanceof AuthError) {
          localStorage.removeItem("token");
          router.push("/login");
          return;
        }
        setResult({ slug, error: describeError(e) });
      });

    return () => {
      cancelled = true;
    };
  }, [slug, router]);

  return {
    view: current?.view ?? null,
    error: current?.error ?? "",
    loading: current === null,
  };
}