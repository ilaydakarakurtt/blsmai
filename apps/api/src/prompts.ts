// Gemini'ye gönderilen istem (prompt) metinleri.
// Bu dosyada sadece metin üretilir: API çağrısı, JSON ayrıştırma ya da doğrulama yok.
// Soru stilini değiştirmek istediğinde sadece burayı düzenle.

const EXERCISE_DESCRIPTIONS: Record<string, string> = {
  LOGIC:
    "mantıksal çıkarım ve problem çözme becerisini ölçen (örneğin sayı/şekil dizileri, mantık bulmacaları)",
  MATH: "temel matematik işlem ve problem çözme becerisini ölçen",
  ATTENTION:
    "dikkat ve odaklanma becerisini ölçen (örneğin farkı bulma, hızlı gözlem, detaylara dikkat)",
};

// Hafıza egzersizi: içerik kısa süre gösterilir, sonra gizlenir
export function memoryPrompt(count: number): string {
  return `7-12 yaş arası çocukların KISA SÜRELİ GÖRSEL HAFIZASINI ölçen ${count} adet çoktan seçmeli soru üret, Türkçe olarak.

Çalışma mantığı: Çocuğa önce "memorize" alanındaki içerik birkaç saniye gösterilir, sonra içerik EKRANDAN KAYBOLUR ve ancak ondan sonra "text" sorusu ile seçenekler görünür. Yani çocuk soruyu cevaplarken "memorize" içeriğini göremez, aklında tutmuş olması gerekir.

Soru tipleri (aralarında çeşitlilik olsun):
- Sayı dizisi: "7  2  9  4" ➜ "Az önce gördüğün sayılardan 3. sıradaki hangisiydi?"
- Emoji dizisi: "🍎 🚗 ⭐ 🐱 🌸" ➜ "⭐'ten hemen sonra hangisi geliyordu?"
- Eksik/fazla olan: "🔴 🔵 🟢 🟡" ➜ "Az önce gösterilenler arasında hangisi YOKTU?" (seçeneklerden biri gösterilmeyen bir emoji olsun)
- Konum: "⬜ ⬜ ⭐ ⬜ ⬜" ➜ "Yıldız kaçıncı kutudaydı?"
- Renk/şekil sırası: "🔺 🔵 🟩" ➜ "Ortadaki şekil hangisiydi?"

ZORUNLU KURALLAR:
- "memorize" alanı 4 ile 6 öğe içersin; ilk sorular daha kolay (4 öğe), sonraki sorular daha zor (5-6 öğe) olsun
- Öğeler arası boşluk bırak (örn. "7  2  9  4")
- Sıra ya da komşuluk soruluyorsa "memorize" içindeki öğeler birbirinden FARKLI olsun, aksi halde cevap belirsiz olur
- "text" alanı ASLA doğru cevabı ele vermesin ve "görseldeki", "yukarıdaki" gibi ifadeler kullanmasın (içerik artık gizli); bunun yerine "Az önce gördüğün..." gibi ifadeler kullan
- "memorizeSeconds" 3 ile 5 arasında bir tam sayı olsun
- Her sorunun tam olarak 4 seçeneği olsun ve sadece biri doğru olsun
- Cevabı vermeden önce her sorunun doğru cevabını "memorize" içeriğiyle karşılaştırıp kontrol et
- SADECE aşağıdaki JSON formatında, başka hiçbir açıklama olmadan cevap ver:

[
  {
    "text": "Az önce gördüğün sayılardan 3. sıradaki hangisiydi?",
    "memorize": "7  2  9  4",
    "memorizeSeconds": 3,
    "options": ["9", "2", "4", "7"],
    "correctIndex": 0
  }
]`;
}

// Mantık / Matematik / Dikkat egzersizleri: sürekli görünen emoji bulmaca
export function exercisePrompt(category: string, count: number): string {
  const description = EXERCISE_DESCRIPTIONS[category] ?? EXERCISE_DESCRIPTIONS.LOGIC;

  return `${description} ${count} adet çoktan seçmeli soru üret, Türkçe olarak.

ZORUNLU KURALLAR:
- Her sorunun tam olarak 4 seçeneği olsun
- Sadece bir doğru cevap olsun
- Sorular kısa, net ve eğlenceli olsun (bir egzersiz/oyun havasında)
- Zorluk seviyesi orta düzeyde olsun
- HER SORUDA "visual" alanı ZORUNLU ve DOLU olmalı, asla boş bırakma. "visual" alanı, soruyu çözmek için gereken TÜM bilgiyi (örüntü, eşleştirme, sayılar, semboller) içermeli.
- Eğer "text" alanında "görseldeki", "yukarıdaki", "örüntüye göre", "eşleştirmelere göre" gibi bir ifade kullanıyorsan, o örüntünün/eşleştirmenin TAMAMI mutlaka "visual" alanında eksiksiz yazılı olmalı. Öğrenci SADECE "visual" alanına bakarak soruyu çözebilmeli.
- "visual" alanında satır atlamak için \\n kullan

Örnekler:
- Mantık/dizi sorusu: "visual": "🚗🟢 ➜ 68\\n🚗🔵 ➜ 87\\n🚗🔴 ➜ ?"
- Matematik: "visual": "🍇 = 5\\n🍏 = 8\\n🍇 + 🍏 = ?"
- Dikkat: "visual": "🔵🔵🔵🔴🔵🔵"

SADECE aşağıdaki JSON formatında, başka hiçbir açıklama/metin olmadan cevap ver:

[
  {
    "text": "Soru metni?",
    "visual": "🚗🟢 ➜ 68\\n🚗🔵 ➜ 87\\n🚗🔴 ➜ ?",
    "options": ["Seçenek A", "Seçenek B", "Seçenek C", "Seçenek D"],
    "correctIndex": 0
  }
]`;
}

// Öğretmenin konu verip quiz sorusu üretmesi için
export function quizPrompt(topic: string, count: number): string {
  return `"${topic}" konusu hakkında, Türkçe olarak ${count} adet çoktan seçmeli quiz sorusu üret.

Kurallar:
- Her sorunun tam olarak 4 seçeneği olsun
- Sadece bir doğru cevap olsun
- Sorular net, kısa ve anlaşılır olsun
- SADECE aşağıdaki JSON formatında, başka hiçbir açıklama/metin olmadan cevap ver:

[
  {
    "text": "Soru metni?",
    "options": ["Seçenek A", "Seçenek B", "Seçenek C", "Seçenek D"],
    "correctIndex": 0
  }
]

correctIndex, doğru cevabın options dizisindeki index'i olsun (0'dan başlar).`;
}

// Ders konusu: kısa konu anlatımı + geliştirici sorular
function lessonSubjectNote(subjectLabel: string, grade: number): string {
  switch (subjectLabel) {
    case "İngilizce":
      return `- Konu anlatımını TÜRKÇE yaz, İngilizce kelime ve cümleleri örnek olarak ver (örn. "elma = apple 🍎")
- Sorular İngilizce kelime/cümle bilgisini ölçsün; soru kökü Türkçe, seçenekler İngilizce olabilir
- İngilizce örnekler ${grade}. sınıf düzeyinde çok basit olsun`;
    case "Matematik":
      return `- Tüm hesaplamaları dikkatle yap ve her sorunun cevabını işlemle doğrula
- Sayıları ve nesneleri emojilerle göster (örn. 🍎🍎🍎 + 🍎🍎)`;
    case "Türkçe":
      return `- Örnek cümleleri ve kelimeleri çocukların günlük hayatından seç
- Yazım ve noktalama bilgisini sadece ${grade}. sınıf düzeyinde ver`;
    default:
      return `- Örnekleri çocukların günlük hayatından seç`;
  }
}

export function lessonPrompt(subjectLabel: string, grade: number, topic: string): string {
  return `Türkiye'de ${grade}. sınıf "${subjectLabel}" dersi, "${topic}" konusu için; 6-9 yaşındaki çocuklara uygun KISA bir konu anlatımı ve 5 adet geliştirici çoktan seçmeli soru hazırla. Türkçe yaz.

KONU ANLATIMI KURALLARI:
- "summary": 3 ile 5 kısa paragraf (her biri en fazla 2 cümle). Çok basit, sıcak ve çocuk dostu bir dil kullan. Paragraflara uygun birer emoji koyabilirsin.
- "keyPoints": çocuğun aklında tutması gereken 3 kısa madde
- Bilgi ${grade}. sınıf seviyesini aşmasın. Emin olmadığın bir bilgiyi YAZMA.

SORU KURALLARI:
- Tam 5 soru olsun; kolaydan zora doğru sıralansın
- Her sorunun tam olarak 4 seçeneği olsun ve sadece biri doğru olsun
- Seçenekler her zaman metin olsun (sayı da olsa tırnak içinde yaz: "12")
- "explanation": doğru cevabın nedenini 1 kısa cümleyle açıkla (çocuk yanlış yaptığında bunu okuyacak)
- Sorular konu anlatımındaki bilgileri ölçsün, eğlenceli ve geliştirici olsun
- Cevabı vermeden önce her sorunun doğru cevabını kontrol et
${lessonSubjectNote(subjectLabel, grade)}

SADECE aşağıdaki JSON formatında, başka hiçbir açıklama olmadan cevap ver:

{
  "summary": ["Birinci kısa paragraf 🌟", "İkinci kısa paragraf"],
  "keyPoints": ["Kısa madde 1", "Kısa madde 2", "Kısa madde 3"],
  "questions": [
    {
      "text": "Soru metni?",
      "options": ["Seçenek A", "Seçenek B", "Seçenek C", "Seçenek D"],
      "correctIndex": 0,
      "explanation": "Doğru cevabın kısa açıklaması."
    }
  ]
}`;

}

// BİLSEM tarzı deneme sınavı (genel zihinsel yetenek: örüntü, analoji, matris, şifre çözme...)
function examLevelNote(grade: number): string {
  switch (grade) {
    case 1:
      return `- Öğrenci 6-7 yaşında (1. sınıf). Çok basit tut: 3-4 öğelik örüntüler, 20'ye kadar sayılar, tek adımlı kurallar, çok kolay matrisler.`;
    case 2:
      return `- Öğrenci 7-8 yaşında (2. sınıf). Orta düzey: iki özellikli örüntüler (renk + şekil), 100'e kadar sayı dizileri (+2, +5, +10, azalan diziler), basit şifre çözme, 3x3 matrisler.`;
    default:
      return `- Öğrenci 8-9 yaşında (3. sınıf). Biraz daha zor: iki adımlı kurallar, artışı değişen diziler (+1, +2, +3...), şifre çözme ve basit hesap, satır ve sütun kuralı olan matrisler, 3 kişilik sıralama mantığı.`;
  }
}

export function examPrompt(grade: number, count: number): string {
  return `Türkiye'deki BİLSEM (Bilim ve Sanat Merkezi) genel zihinsel yetenek tarama sınavına hazırlık için, ${grade}. sınıf öğrencilerine uygun ${count} adet çoktan seçmeli deneme sorusu hazırla. Türkçe yaz.

Sorular emoji ve kısa metinle kurulan görsel akıl yürütme soruları olmalı. Soru türleri ("category" alanına bu anahtarları aynen yaz):
- PATTERN: emoji/şekil örüntüsünün devamını bulma
- ANALOGY: benzetim (örn. "🐦 : ✈️ = 🐟 : ?" ya da kelime ilişkisi)
- MATRIX: 3x3 emoji matrisinde ❓ olan kutuyu bulma
- CODE: şifre çözme (emoji çiftleri sayılara karşılık gelir, yeni çifti bul)
- NUMBER: sayı dizisi
- LOGIC: kısa mantık / çıkarım sorusu
- ODD: farklı olanı bulma (sınıflandırma)
- ATTENTION: dikkatle sayma / farkı bulma

ZORUNLU KURALLAR:
${examLevelNote(grade)}
- Her türden en az 2 soru olsun; türler karışık sırada gelsin, art arda aynı tür olmasın
- Soruları kolaydan zora doğru sırala
- Her sorunun tam olarak 4 FARKLI seçeneği olsun ve YALNIZCA BİR doğru cevabı olsun
- Birden fazla kurala göre cevaplanabilecek belirsiz örüntüler YAZMA; kural tek ve açık olsun
- "visual" alanı HER SORUDA dolu olmalı ve soruyu çözmek için gereken TÜM bilgiyi içermeli (öğrenci yalnızca "visual" ve "text" alanlarına bakarak çözebilmeli)
- "visual" alanında satır atlamak için \\n kullan; matrislerde her satırı 3 öğe olarak boşlukla ayır, eksik kutuyu ❓ ile göster
- Yalnızca yaygın, basit emojiler kullan (🔴🔵🟢🟡🟣🟠 🟥🟦🟩🟨 ⭐ ❤️ 🔺 🔷 🍎 🍌 🍇 🐱 🐶 🚗 vb.); bayrak emojisi kullanma
- "text" alanı kısa ve çocuk dostu olsun ve doğru cevabı ele vermesin
- Seçenekler her zaman metin olsun (sayı da olsa tırnak içinde yaz: "12")
- Cevabı vermeden önce kuralı adım adım doğrula. "explanation" alanına kuralı ve doğru cevabın nedenini 1-2 kısa cümleyle yaz
- SADECE aşağıdaki JSON dizisi formatında, başka hiçbir açıklama olmadan cevap ver:

[
  {
    "category": "PATTERN",
    "text": "Aşağıdaki örüntüde ❓ yerine hangisi gelmelidir?",
    "visual": "🔴 🔵 🔴 🔵 🔴 ❓",
    "options": ["🔴", "🔵", "🟢", "🟡"],
    "correctIndex": 1,
    "explanation": "Kırmızı ve mavi sırayla tekrar ediyor. Kırmızıdan sonra mavi gelir."
  },
  {
    "category": "NUMBER",
    "text": "Sayı dizisinde ❓ yerine hangi sayı gelmelidir?",
    "visual": "2  4  6  8  ❓",
    "options": ["9", "10", "12", "14"],
    "correctIndex": 1,
    "explanation": "Sayılar her adımda 2 artıyor. 8'den sonra 10 gelir."
  }
]`;
}