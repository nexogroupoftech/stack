import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "StackStruct — Folder Structure Generator",
  description: "Paste a tree-style folder structure, get a real ZIP file.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
