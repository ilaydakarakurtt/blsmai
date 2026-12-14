"use client";

import { useState } from "react";
import WordFlashcard from "./WordFlashcard";
import type { Subject, SubjectTabKey } from "@/lib/subjects";

const TAB_LABELS: Record<SubjectTabKey, { label: string; emoji: string }> = {
  words: { label: "Kelimeler", emoji: "🃏" },
  sentences: { label: "Cümleler", emoji: "💬" },
};

export default function SubjectTabs({ subject }: { subject: Subject }) {
  const availableTabs = subject.tabs ?? [];
  const [activeTab, setActiveTab] = useState<SubjectTabKey>(
    availableTabs[0] ?? "words",
  );
  const [revealedSentences, setRevealedSentences] = useState<
    Record<string, boolean>
  >({});

  if (availableTabs.length === 0) {
    return null;
  }

  function toggleSentence(id: string) {
    setRevealedSentences((prev) => ({ ...prev, [id]: !prev[id] }));
  }

  return (
    <div className="space-y-5">
      {/* Alt Seçenek Çubuğu */}
      <div className="flex flex-wrap gap-2">
        {availableTabs.map((tabKey) => {
          const isSelected = activeTab === tabKey;
          const meta = TAB_LABELS[tabKey];
          return (
            <button
              key={tabKey}
              type="button"
              onClick={() => setActiveTab(tabKey)}
              className={`cursor-pointer rounded-2xl px-4 py-2.5 text-sm font-extrabold transition active:scale-95 ${
                isSelected
                  ? "bg-violet-600 text-white shadow-md shadow-violet-300/60"
                  : "bg-white text-violet-800 shadow-sm hover:bg-violet-50"
              }`}
            >
              {meta.emoji} {meta.label}
            </button>
          );
        })}
      </div>

      {/* Kelimeler Sekmesi */}
      {activeTab === "words" && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {(subject.words ?? []).map((card) => (
            <WordFlashcard key={card.id} card={card} />
          ))}
        </div>
      )}

      {/* Cümleler Sekmesi */}
      {activeTab === "sentences" && (
        <div className="space-y-3">
          {(subject.sentences ?? []).map((item) => {
            const showTr = !!revealedSentences[item.id];
            return (
              <div
                key={item.id}
                className="flex flex-col justify-between gap-3 rounded-3xl border border-violet-100 bg-white p-5 shadow-sm sm:flex-row sm:items-center"
              >
                <div>
                  <p className="text-base font-extrabold text-violet-950">
                    {item.en}
                  </p>
                  {showTr && (
                    <p className="mt-1 text-sm font-semibold text-violet-600">
                      {item.tr}
                    </p>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => toggleSentence(item.id)}
                  className="shrink-0 cursor-pointer rounded-xl bg-violet-50 px-3.5 py-2 text-xs font-extrabold text-violet-700 transition hover:bg-violet-100 active:scale-95"
                >
                  {showTr ? "Türkçeyi Gizle" : "Türkçesini Gör"}
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
