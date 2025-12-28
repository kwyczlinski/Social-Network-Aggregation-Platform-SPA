import type { Metadata } from "next";
import "./globals.scss";

export const metadata: Metadata = {
  title: "Social Agregator",
  description: "Projekt zaliczeniowy Frontend Development",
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
