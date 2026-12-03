"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { API_URL } from "@/lib/api";

interface Question {
  text: string;
  visual?: string;
  memorize?: string;
  memorizeSeconds?: number;
  options: string[];
  correctIndex: number;
}

const categoryLabels: Record<string, string> = {
  MEMORY: "Hafıza",
  LOGIC: "Mantık",
  MATH: "Matematik",
  ATTENTION: "Dikkat",
};

const DEFAULT_MEMORIZE_SECONDS = 4;

export default function ExerciseSolvePage() {
  const { category } = useParams<{ category: string }>();
  const router = useRouter();

  const [questions, setQuestions] = useState<Question[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [correctCount, setCorrectCount] = useState(0);
  const [finished, setFinished] = useState(false);

  const [memorizing, setMemorizing] = useState(false);
  const [countdown, setCountdown] = useState(0);

  useEffect(() => {
    async function fetchQuestions() {
      const token = localStorage.getItem("token");
      if (!token) {
        router.push("/student-login");
        return;
      }

      const res = await fetch(`${API_URL}/api/brain-exercises/generate`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ category, count: 5 }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Sorular üretilemedi");
        setLoading(false);
        return;
      }

      const first: Question | undefined = data.questions[0];
      setQuestions(data.questions);
      setMemorizing(Boolean(first?.memorize));
      setCountdown(first?.memorizeSeconds ?? DEFAULT_MEMORIZE_SECONDS);
      setLoading(false);
    }

    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchQuestions();
  }, [category, router]);

  // Hafıza içeriği için geri sayım: süre bitince içerik gizlenir, soru görünür
  useEffect(() => {
    if (!memorizing) return;

    const timer = setTimeout(() => {
      if (countdown <= 1) {
        setCountdown(0);
        setMemorizing(false);
      } else {
        setCountdown(countdown - 1);
      }
    }, 1000);

    return () => clearTimeout(timer);
  }, [memorizing, countdown]);

  async function handleAnswer(index: number) {
    if (selected !== null) return;
    setSelected(index);

    const isCorrect = index === questions[currentIndex].correctIndex;
    const newCorrectCount = isCorrect ? correctCount + 1 : correctCount;
    if (isCorrect) setCorrectCount(newCorrectCount);

    setTimeout(async () => {
      if (currentIndex + 1 < questions.length) {
        const next = questions[currentIndex + 1];
        setCurrentIndex(currentIndex + 1);
        setSelected(null);
        setMemorizing(Boolean(next.memorize));
        setCountdown(next.memorizeSeconds ?? DEFAULT_MEMORIZE_SECONDS);
      } else {
        setFinished(true);
        const token = localStorage.getItem("token");
        await fetch(`${API_URL}/api/brain-exercises/submit`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            category,
            correctCount: newCorrectCount,
            totalQuestions: questions.length,
          }),
        });
      }
    }, 1000);
  }

  if (loading) return <div className="p-8">Sorular hazırlanıyor...</div>;

  if (error) {
    return (
      <div className="p-8 text-center space-y-3">
        <p className="text-red-600">{error}</p>
        <button
          onClick={() => window.location.reload()}
          className="bg-black text-white rounded px-4 py-2"
        >
          Tekrar dene
        </button>
        <div>
          <a
            href="/student/brain-exercises"
            className="text-blue-600 underline text-sm"
          >
            Geri dön
          </a>
        </div>
      </div>
    );
  }

  if (finished) {
    const score = Math.round((correctCount / questions.length) * 100);
    return (
      <div className="max-w-md mx-auto p-8 text-center space-y-4">
        <h1 className="text-2xl font-bold">Tamamlandı! 🎉</h1>
        <p className="text-4xl font-bold text-green-600">{score}</p>
        <p className="text-gray-500">
          {correctCount} / {questions.length} doğru
        </p>
        <a
          href="/student/brain-exercises"
          className="text-blue-600 underline text-sm"
        >
          Egzersizlere dön
        </a>
      </div>
    );
  }

  const q = questions[currentIndex];
  const totalSeconds = q.memorizeSeconds ?? DEFAULT_MEMORIZE_SECONDS;

  const header = (
    <div className="flex justify-between text-sm text-gray-500">
      <span>{categoryLabels[category] ?? category}</span>
      <span>
        {currentIndex + 1} / {questions.length}
      </span>
    </div>
  );

  // 1. aşama: ezberlenecek içerik (soru ve seçenekler henüz gizli)
  if (memorizing && q.memorize) {
    return (
      <div className="max-w-md mx-auto p-8 space-y-6 text-center">
        {header}
        <p className="text-lg font-semibold">
          Dikkatlice bak ve aklında tut! 👀
        </p>
        <div className="bg-gray-50 border rounded-lg p-8 text-4xl font-mono whitespace-pre-line leading-relaxed">
          {q.memorize}
        </div>
        <div className="w-full h-2 bg-gray-200 rounded">
          <div
            className="h-2 bg-purple-500 rounded transition-all duration-1000 ease-linear"
            style={{ width: `${(countdown / totalSeconds) * 100}%` }}
          />
        </div>
        <p className="text-gray-500">{countdown} sn</p>
      </div>
    );
  }

  // 2. aşama: soru ve seçenekler (hafıza içeriği artık görünmüyor)
  return (
    <div className="max-w-md mx-auto p-8 space-y-6">
      {header}

      {q.memorize && (
        <p className="text-center text-sm text-purple-700 bg-purple-50 rounded p-2">
          🧠 Az önce gördüklerini hatırla!
        </p>
      )}

      <h2 className="text-xl font-bold text-center">{q.text}</h2>

      {q.visual && (
        <div className="bg-gray-50 border rounded-lg p-6 text-center text-2xl font-mono whitespace-pre-line leading-relaxed">
          {q.visual}
        </div>
      )}

      <div className="grid grid-cols-2 gap-3">
        {q.options.map((opt, i) => {
          let colorClass = "bg-white";
          if (selected !== null) {
            if (i === q.correctIndex)
              colorClass = "bg-green-100 border-green-600";
            else if (i === selected) colorClass = "bg-red-100 border-red-600";
          }
          return (
            <button
              key={i}
              onClick={() => handleAnswer(i)}
              className={`border-2 rounded p-4 text-xl ${colorClass}`}
            >
              {opt}
            </button>
          );
        })}
      </div>
    </div>
  );
}
