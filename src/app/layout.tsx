import type { Metadata } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
  variable: "--font-plus-jakarta-sans",
});

export const metadata: Metadata = {
  title: "BudgetNoypi - Filipino Budget Tracker",
  description: "Track your budget the Filipino way with BudgetNoypi",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
      </head>
      <body
        className={`${plusJakartaSans.variable} font-sans antialiased`}
        style={{ fontFamily: 'var(--font-plus-jakarta-sans), ui-sans-serif, system-ui' }}
      >
        {children}
      </body>
    </html>
  );
}
