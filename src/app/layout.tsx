import type { Metadata, Viewport } from "next";
import { Cormorant_Garamond, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { StoreProvider } from "@/components/shared/StoreProvider";

const cormorant = Cormorant_Garamond({
  variable: "--font-cormorant",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const jakarta = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#350B0D",
};

export const metadata: Metadata = {
  title: "SHARAN SILKS | Pure Silk Sarees – A Legacy Woven in Pure Silk",
  description:
    "Discover authentic handwoven Kanchipuram, Banarasi, Dharmavaram, Mysore, Gadwal, and Uppada pure silk sarees crafted from our looms to your traditions.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${cormorant.variable} ${jakarta.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col overflow-x-clip bg-[#F8F2E9] text-[#2B1916]">
        <StoreProvider>{children}</StoreProvider>
      </body>
    </html>
  );
}
