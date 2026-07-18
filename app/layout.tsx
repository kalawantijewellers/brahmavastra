import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"),
  title: { default: "BrahmaVastra — Premium Indian Streetwear", template: "%s | BrahmaVastra" },
  description:
    "BrahmaVastra crafts premium shirts, t-shirts, pants and trousers in India — bold streetwear with an Indian soul.",
  openGraph: { siteName: "BrahmaVastra", type: "website", locale: "en_IN" },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-IN">
      <body>{children}</body>
    </html>
  );
}
