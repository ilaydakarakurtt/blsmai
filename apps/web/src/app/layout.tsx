import type { Metadata } from "next";
import { Nunito } from "next/font/google";
import "./globals.css";

const nunito = Nunito({
  subsets: ["latin", "latin-ext"],
});

export const metadata: Metadata = {
  title: "Fedu Clone",
  description: "Eğlenerek öğren: quizler, ödevler ve beyin egzersizleri",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="tr">
      <body className={`${nunito.className} antialiased`}>{children}</body>
    </html>
  );
}
