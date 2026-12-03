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