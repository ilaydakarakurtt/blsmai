// 1-3. sınıf ders ve konu listesi.
// DİKKAT: Konu başlıkları resmî öğretim programından birebir alınmadı, çocuk dostu bir taslaktır.
// Resmî programlar: https://tymm.meb.gov.tr  Kontrol edip aşağıdaki listeleri düzenleyebilirsin.
// Bir konunun başlığını değiştirirsen, o konu için daha önce üretilmiş ders içeriği kullanılmaz
// ve ilk tıklamada yeniden üretilir.
// Ders anahtarları (matematik, turkce...) web tarafındaki lib/subjects.ts ile aynı olmalı.

export const GRADES = [1, 2, 3];

interface GradeData {
  note?: string; // bu sınıfta ders yoksa gösterilecek açıklama
  topics: string[]; // boşsa ders o sınıfta kilitli görünür
}

interface SubjectData {
  label: string;
  grades: Record<number, GradeData>;
}

const CURRICULUM: Record<string, SubjectData> = {
  ingilizce: {
    label: "İngilizce",
    grades: {
      1: { note: "İngilizce, 1. sınıf ders çizelgesinde yer almıyor.", topics: [] },
      2: {
        topics: [
          "Selamlaşma (Hello! / Goodbye!)",
          "Kendimizi Tanıtalım (My name is...)",
          "Sayılar 1-10 (Numbers)",
          "Renkler (Colours)",
          "Ailem (My Family)",
          "Hayvanlar (Animals)",
          "Oyuncaklar (Toys)",
          "Meyveler (Fruits)",
        ],
      },
      3: {
        topics: [
          "Arkadaşlarımız ve Tanışma (Friends)",
          "Duygularımız (Feelings)",
          "Vücudumuz (Body Parts)",
          "Okul Eşyaları (Classroom Objects)",
          "Yiyecek ve İçecekler (Food and Drinks)",
          "Yapabildiklerimiz (I can...)",
          "Hava Durumu ve Mevsimler (Weather)",
        ],
      },
    },
  },
  matematik: {
    label: "Matematik",
    grades: {
      1: {
        topics: [
          "20'ye Kadar Sayılar",
          "Sayıları Karşılaştırma ve Sıralama",
          "Toplama İşlemi",
          "Çıkarma İşlemi",
          "Geometrik Şekiller",
          "Uzunluk Ölçme",
          "Tam Saatler",
          "Paralarımız",
          "Örüntüler",
        ],
      },
      2: {
        topics: [
          "100'e Kadar Sayılar",
          "Toplama İşlemi (Eldeli ve Eldesiz)",
          "Çıkarma İşlemi (Onluk Bozarak)",
          "Çarpma İşlemine Giriş",
          "Bölme İşlemine Giriş",
          "Kesirler (Yarım ve Çeyrek)",
          "Geometrik Şekiller ve Cisimler",
          "Uzunluk, Tartma ve Sıvı Ölçme",
          "Zaman Ölçme (Saat ve Takvim)",
          "Tablo ve Sütun Grafiği",
        ],
      },
      3: {
        topics: [
          "1000'e Kadar Sayılar",
          "Toplama ve Çıkarma İşlemleri",
          "Çarpma İşlemi",
          "Bölme İşlemi",
          "Kesirler",
          "Geometrik Cisimler ve Şekiller",
          "Çevre Uzunluğu",
          "Uzunluk, Kütle ve Sıvı Ölçme",
          "Zaman Ölçme",
          "Para ve Tablo Okuma",
        ],
      },
    },
  },
  turkce: {
    label: "Türkçe",
    grades: {
      1: {
        topics: [
          "Sesleri ve Harfleri Tanıma",
          "Hece ve Sözcük Oluşturma",
          "Cümle Okuma ve Yazma",
          "Büyük Harflerin Kullanımı",
          "Nokta ve Soru İşareti",
          "Kısa Metinleri Anlama",
          "Dinleme ve Konuşma",
        ],
      },
      2: {
        topics: [
          "Hece ve Sözcükler",
          "Zıt Anlamlı Sözcükler",
          "Cümle ve Noktalama İşaretleri",
          "Büyük Harfler ve Yazım Kuralları",
          "Okuduğunu Anlama",
          "Olayları Sıraya Koyma",
          "Şiir ve Tekerleme",
          "Kısa Metin Yazma",
        ],
      },
      3: {
        topics: [
          "Okuma ve Anlama (Metin Türleri)",
          "Eş Anlamlı ve Zıt Anlamlı Sözcükler",
          "Yazım Kuralları",
          "Noktalama İşaretleri",
          "Hikaye Edici Metinler (Kişi, Yer, Zaman, Olay)",
          "Bilgilendirici Metinler",
          "Deyimler ve Atasözleri",
          "Kısa Yazılar Yazma",
        ],
      },
    },
  },
  "hayat-bilgisi": {
    label: "Hayat Bilgisi",
    grades: {
      1: {
        topics: [
          "Okulumuzda Hayat (okul kuralları, sınıf ve arkadaşlık)",
          "Evimizde Hayat (aile üyeleri, evdeki görevler)",
          "Sağlıklı Hayat (temizlik, beslenme, uyku)",
          "Güvenli Hayat (trafik kuralları, tehlikelerden korunma)",
          "Ülkemizde Hayat (bayrağımız, millî bayramlar)",
          "Doğada Hayat (canlılar, mevsimler, hava durumu)",
        ],
      },
      2: {
        topics: [
          "Okulumuzda Hayat (haklarımız ve sorumluluklarımız)",
          "Evimizde Hayat (ailemiz, evdeki sorumluluklarımız)",
          "Sağlıklı Hayat (dengeli beslenme, kişisel bakım)",
          "Güvenli Hayat (acil durumlar, trafik güvenliği)",
          "Ülkemizde Hayat (millî bayramlar, ülkemizin yerleri)",
          "Doğada Hayat (hayvanlar, bitkiler, mevsimler)",
        ],
      },
      3: {
        topics: [
          "Okulumuzda Hayat (grup çalışması, kurallar)",
          "Evimizde Hayat (ihtiyaçlar ve istekler)",
          "Sağlıklı Hayat (hastalıklardan korunma, spor)",
          "Güvenli Hayat (afetlere hazırlık, trafik)",
          "Ülkemizde Hayat (değerlerimiz, millî birlik)",
          "Doğada Hayat (canlılar ve çevre, geri dönüşüm)",
        ],
      },
    },
  },
  "fen-bilimleri": {
    label: "Fen Bilimleri",
    grades: {
      1: {
        note: "Fen Bilimleri 3. sınıftan itibaren okutuluyor. 1. sınıfta bu konular Hayat Bilgisi dersinde işleniyor.",
        topics: [],
      },
      2: {
        note: "Fen Bilimleri 3. sınıftan itibaren okutuluyor. 2. sınıfta bu konular Hayat Bilgisi dersinde işleniyor.",
        topics: [],
      },
      3: {
        topics: [
          "Gezegenimiz Dünya",
          "Beş Duyumuz",
          "Kuvvetin Etkileri (İtme ve Çekme)",
          "Maddeyi Tanıyalım (Katı, Sıvı, Gaz)",
          "Işık ve Ses",
          "Canlılar Dünyası",
          "Evimizde Elektrik",
        ],
      },
    },
  },
  "sosyal-bilgiler": {
    label: "Sosyal Bilgiler",
    grades: {
      1: { note: "Sosyal Bilgiler 4. sınıfta başlıyor. 1-3. sınıflarda Hayat Bilgisi dersi var.", topics: [] },
      2: { note: "Sosyal Bilgiler 4. sınıfta başlıyor. 1-3. sınıflarda Hayat Bilgisi dersi var.", topics: [] },
      3: { note: "Sosyal Bilgiler 4. sınıfta başlıyor. 1-3. sınıflarda Hayat Bilgisi dersi var.", topics: [] },
    },
  },
};

const TURKISH_MAP: Record<string, string> = {
  ç: "c", ğ: "g", ı: "i", İ: "i", ö: "o", ş: "s", ü: "u",
  Ç: "c", Ğ: "g", Ö: "o", Ş: "s", Ü: "u",
  â: "a", î: "i", û: "u", Â: "a", Î: "i", Û: "u",
};

// "20'ye Kadar Sayılar" -> "20-ye-kadar-sayilar"
function slugify(text: string): string {
  return text
    .replace(/[çğıİöşüÇĞÖŞÜâîûÂÎÛ]/g, (c) => TURKISH_MAP[c])
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

function getSubject(slug: string): SubjectData | null {
  return Object.prototype.hasOwnProperty.call(CURRICULUM, slug) ? CURRICULUM[slug] : null;
}

export interface TopicView {
  id: string;
  title: string;
}

export interface GradeView {
  grade: number;
  available: boolean;
  note: string | null;
  topics: TopicView[];
}

export interface SubjectView {
  slug: string;
  label: string;
  grades: GradeView[];
}

// Ders sayfasında gösterilecek sınıf + konu listesi
export function getCurriculumView(slug: string): SubjectView | null {
  const subject = getSubject(slug);
  if (!subject) return null;

  return {
    slug,
    label: subject.label,
    grades: GRADES.map((grade) => {
      const data = subject.grades[grade] ?? { topics: [] };
      return {
        grade,
        available: data.topics.length > 0,
        note: data.note ?? null,
        topics: data.topics.map((title) => ({ id: slugify(title), title })),
      };
    }),
  };
}

// Geçerli bir ders / sınıf / konu üçlüsü mü? Öyleyse konunun adını döndürür
export function findTopic(
  slug: string,
  grade: number,
  topicId: string
): { subjectLabel: string; title: string } | null {
  const subject = getSubject(slug);
  if (!subject) return null;

  const data = subject.grades[grade];
  if (!data) return null;

  const title = data.topics.find((t) => slugify(t) === topicId);
  return title ? { subjectLabel: subject.label, title } : null;
}