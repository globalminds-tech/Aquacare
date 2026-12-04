import type { Metadata } from "next";

export const metadata: Metadata = {
  title: {
    default: "AquaCare Admin Portal",
    template: "%s | AquaCare Admin",
  },
  description: "Aqua Care Hi-Tech Systems — E-Commerce, Inventory & Orders Admin Console",
  robots: {
    index: false,
    follow: false,
  },
};

export default function AdminPortalLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
