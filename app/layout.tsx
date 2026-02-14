import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { Providers } from "@/components/providers";
import { Toaster } from "@/components/ui/sonner";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "MiroCortex - Your AI-Powered Second Brain",
  description: "Transform your knowledge into insight with MiroCortex",
  icons: {
    icon: '/logo/mirocortex.png',
    apple: '/logo/mirocortex.png',
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={inter.className} style={{ fontFamily: "'Segoe UI', " + inter.style.fontFamily + ", system-ui, sans-serif" }} suppressHydrationWarning>
        <Providers>
          {children}
          <Toaster theme="dark" position="bottom-right" />
        </Providers>
      </body>
    </html>
  );
}
