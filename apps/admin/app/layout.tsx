import type { Metadata } from "next";
import { Poppins } from "next/font/google";
import "./globals.css";

const poppins = Poppins({
  variable: "--font-poppins",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "AquaCare Admin Portal",
    template: "%s | AquaCare Admin",
  },
  description: "Aqua Care Hi-Tech System — E-Commerce, Inventory & Orders Admin Console",
  icons: {
    icon: "/icon.png",
  },
  robots: {
    index: false,
    follow: false,
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${poppins.variable} ${poppins.className} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-white text-neutral-900">
        {/* {children} */}
        <main className="flex-1 flex items-center justify-center min-h-screen px-6 text-center">
          <div className="space-y-2">
            <p className="text-xl sm:text-2xl font-medium tracking-tight text-neutral-900">
              Monthly server usage &amp; compute hours limit exceeded.
            </p>
            <p className="text-sm sm:text-base text-neutral-600">
              Please contact the administration.
            </p>
          </div>
        </main>
      </body>
    </html>
  );
}
