import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Arcade — Your exam, your rules",
  description: "A focused study studio for custom timed tests, PDFs, and progress.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
