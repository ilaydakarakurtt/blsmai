export interface Subject {
  slug: string;
  label: string;
  emoji: string;
  description: string;
  gradient: string; // başlıklar ve ikon kutusu için renk geçişi
  card: string; // ana sayfadaki kartın çerçeve ve arka plan rengi
  chip: string; // etiket (chip) rengi
  button: string; // "Aç" butonunun rengi
}

// Dersleri eklemek / çıkarmak / sırasını değiştirmek için sadece bu listeyi düzenle
// (ders anahtarları apps/api/src/curriculum.ts ile aynı olmalı)
export const SUBJECTS: Subject[] = [
  {
    slug: "ingilizce",
    label: "İngilizce",
    emoji: "🔤",
    description: "Kelimeler, konuşma ve eğlenceli İngilizce etkinlikleri",
    gradient: "from-orange-400 to-amber-500",
    card: "border-orange-300 bg-orange-50/60",
    chip: "bg-orange-100 text-orange-800",
    button: "border-orange-300 text-orange-700 hover:bg-orange-100",
  },
  {
    slug: "turkce",
    label: "Türkçe",
    emoji: "📖",
    description: "Okuma, yazma ve anlama çalışmaları",
    gradient: "from-rose-400 to-red-500",
    card: "border-rose-300 bg-rose-50/60",
    chip: "bg-rose-100 text-rose-800",
    button: "border-rose-300 text-rose-700 hover:bg-rose-100",
  },
  {
    slug: "matematik",
    label: "Matematik",
    emoji: "🔢",
    description: "Sayılar, işlemler ve problem çözme",
    gradient: "from-sky-400 to-blue-500",
    card: "border-sky-300 bg-sky-50/60",
    chip: "bg-sky-100 text-sky-800",
    button: "border-sky-300 text-sky-700 hover:bg-sky-100",
  },
  {
    slug: "fen-bilimleri",
    label: "Fen Bilimleri",
    emoji: "🔬",
    description: "Deneyler, canlılar ve doğa olayları",
    gradient: "from-emerald-400 to-green-500",
    card: "border-emerald-300 bg-emerald-50/60",
    chip: "bg-emerald-100 text-emerald-800",
    button: "border-emerald-300 text-emerald-700 hover:bg-emerald-100",
  },
  {
    slug: "hayat-bilgisi",
    label: "Hayat Bilgisi",
    emoji: "🌳",
    description: "Çevremizi ve günlük hayatı tanıyoruz",
    gradient: "from-violet-400 to-purple-500",
    card: "border-violet-300 bg-violet-50/60",
    chip: "bg-violet-100 text-violet-800",
    button: "border-violet-300 text-violet-700 hover:bg-violet-100",
  },
  {
    slug: "sosyal-bilgiler",
    label: "Sosyal Bilgiler",
    emoji: "🗺️",
    description: "Toplum, tarih ve coğrafya",
    gradient: "from-amber-400 to-yellow-500",
    card: "border-amber-300 bg-amber-50/60",
    chip: "bg-amber-100 text-amber-800",
    button: "border-amber-300 text-amber-700 hover:bg-amber-100",
  },
];

export function getSubject(slug: string): Subject | undefined {
  return SUBJECTS.find((s) => s.slug === slug);
}