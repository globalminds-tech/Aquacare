import type { Metadata } from "next";
import { Unbounded } from "next/font/google";
import "./globals.css";

const unbounded = Unbounded({
  variable: "--font-unbounded",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "AquaCareShop.com | Pure Water Purifiers, RO Systems & Genuine Spares",
    template: "%s | AquaCareShop.com",
  },
  description:
    "Authorized online store for RO, UV, UF, Alkaline, Copper, Under-sink and Commercial water purifiers plus genuine filters & membranes. Free delivery & installation.",
  icons: {
    icon: "/icon.png",
    apple: "/icon.png",
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${unbounded.variable} ${unbounded.className} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-background text-foreground">
        {children}
      </body>
    </html>
  );
}
