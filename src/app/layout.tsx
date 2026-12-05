import type { Metadata } from "next";
import { Inter, JetBrains_Mono, Source_Serif_4 } from "next/font/google";
import { Toaster } from "@/components/ui/sonner";
import "./globals.css";
import { APP_NAME } from "@/lib/brand";

// UI chrome in Inter; document content in a serif (docs/design/TYPOGRAPHY.md) via `font-serif`.
const inter = Inter({ variable: "--font-sans", subsets: ["latin"] });
const sourceSerif = Source_Serif_4({ variable: "--font-serif", subsets: ["latin"] });
const mono = JetBrains_Mono({ variable: "--font-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: { default: APP_NAME, template: `%s · ${APP_NAME}` },
  description: "Create, edit, import and share rich-text documents.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${sourceSerif.variable} ${mono.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col">
        {children}
        {/* Mounted once for the whole app; bottom-right, ≤4s per DESIGN_SYSTEM.md. */}
        <Toaster position="bottom-right" duration={4000} />
      </body>
    </html>
  );
}
