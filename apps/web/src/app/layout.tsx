import "./globals.css"; // Eğer globals.css dosyan farklı bir yerdeyse yolunu ona göre güncelle

export const metadata = {
  title: "BilsemPusula",
  description: "Açıklama",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="tr">
      <body>{children}</body>
    </html>
  );
}
