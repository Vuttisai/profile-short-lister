import type { Metadata } from "next";
import { Inter } from "next/font/google"; // Using Inter for modern look
import "./globals.css";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Resume Intelligence & Outreach Platform",
  description: "AI-powered resume analysis and automated outreach system.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body className={inter.className}>{children}</body>
    </html>
  );
}
