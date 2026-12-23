import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Lumen AI — Research that proves itself",
  description:
    "Research that proves itself. AI research agent that searches the web and academic papers, extracts quotes, verifies claims, and cites every fact with reliability scores.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="antialiased">{children}</body>
    </html>
  );
}
