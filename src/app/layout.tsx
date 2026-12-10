import type { Metadata, Viewport } from "next";
import { Cormorant_Garamond, IBM_Plex_Mono } from "next/font/google";
import { Footer } from "@/components/Footer";
import { ConsoleGreeting } from "@/components/Secrets";
import { AmbientSound } from "@/components/AmbientSound";
import "./globals.css";

const mono = IBM_Plex_Mono({
  variable: "--font-plex-mono",
  subsets: ["latin"],
  weight: ["300", "400"],
  display: "swap",
});

const serif = Cormorant_Garamond({
  variable: "--font-cormorant",
  subsets: ["latin"],
  weight: ["300", "400"],
  style: ["normal", "italic"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "Quillion Black",
  description: "A reasoning test. A riddle that follows. Most will not pass.",
};

export const viewport: Viewport = {
  themeColor: "#000000",
  colorScheme: "dark",
};

/*
 * For those who read the source. Three locks, opened in order.
 * (Plaintext and keys are deliberately not written anywhere in this repo
 * except as the cipher itself.)
 */
const SOURCE_COMMENT = `<!--
   ◈
   You were told to read the source. You listened. Few do.

   VkxHQ0FXIEFDQyBRTFNaTEFIIElaTENEQUMgUkZIIExUQw==

   three locks.
   the first is common to every machine.
   the second turns thirteen.
   the third is our name, without its last three letters.
-->`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // suppressHydrationWarning: the head script adds the `js` class before React hydrates.
    <html lang="en" className={`${mono.variable} ${serif.variable} h-full`} suppressHydrationWarning>
      <head>
        {/* Lets text that decrypts stay hidden until its script runs (no flash). */}
        <script dangerouslySetInnerHTML={{ __html: "document.documentElement.classList.add('js')" }} />
      </head>
      <body className="crt min-h-full flex flex-col">
        <div hidden dangerouslySetInnerHTML={{ __html: SOURCE_COMMENT }} />
        <ConsoleGreeting />
        <div className="absolute top-3 right-3 z-40 sm:top-4 sm:right-4">
          <AmbientSound />
        </div>
        <main className="relative z-10 flex flex-1 flex-col">{children}</main>
        <Footer />
      </body>
    </html>
  );
}
