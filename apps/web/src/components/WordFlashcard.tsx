"use client";

import { useState } from "react";
import type { WordCard } from "@/lib/subjects";

export default function WordFlashcard({ card }: { card: WordCard }) {
  const [flipped, setFlipped] = useState(false);

  return (
    <button
      type="button"
      onClick={() => setFlipped((prev) => !prev)}
      aria-pressed={flipped}
      className="group h-48 w-full cursor-pointer text-left [perspective:1000px] focus:outline-none"
    >
      <div
        className={`relative h-full w-full rounded-3xl transition-transform duration-500 [transform-style:preserve-3d] ${
          flipped ? "[transform:rotateY(180deg)]" : ""
        }`}
      >
        {/* Ön Yüz: İngilizce */}
        <div className="absolute inset-0 flex flex-col justify-between rounded-3xl border border-violet-100 bg-white p-5 shadow-sm transition group-hover:shadow-md [backface-visibility:hidden]">
          <div className="flex items-center justify-between">
            <span className="rounded-full bg-sky-50 px-3 py-1 text-xs font-extrabold text-sky-600">
              🇬🇧 İngilizce
            </span>
            <span className="text-xs font-semibold text-gray-400">
              Çevirmek için tıkla
            </span>
          </div>

          <p className="text-2xl font-extrabold text-violet-950">{card.en}</p>

          <p className="line-clamp-2 text-xs font-semibold text-gray-500">
            {card.exampleEn ?? ""}
          </p>
        </div>

        {/* Arka Yüz: Türkçe */}
        <div className="absolute inset-0 flex flex-col justify-between rounded-3xl border border-indigo-200 bg-linear-to-br from-indigo-500 to-violet-600 p-5 text-white shadow-md [backface-visibility:hidden] [transform:rotateY(180deg)]">
          <div className="flex items-center justify-between">
            <span className="rounded-full bg-white/20 px-3 py-1 text-xs font-extrabold text-white">
              🇹🇷 Türkçe
            </span>
            <span className="text-xs font-semibold text-white/80">
              Geri dönmek için tıkla
            </span>
          </div>

          <p className="text-2xl font-extrabold">{card.tr}</p>

          <p className="line-clamp-2 text-xs font-semibold text-white/90">
            {card.exampleTr ?? ""}
          </p>
        </div>
      </div>
    </button>
  );
}
