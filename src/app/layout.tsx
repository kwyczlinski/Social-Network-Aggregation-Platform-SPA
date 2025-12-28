import type { Metadata } from "next";
import "./globals.scss";

export const metadata: Metadata = {
  title: "Social Agregator",
  description: "Projekt zaliczeniowy",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="pl">
      <body>
        {children}
      </body>
    </html>
  );
}