import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Kinaraid — กินอะไรดี",
  description: "Less Thinking. More Eating. ผู้ช่วยตัดสินใจเรื่องอาหารสำหรับคุณและคนที่บ้าน",
  applicationName: "Kinaraid",
};

export const viewport: Viewport = {
  themeColor: "#fff9f2",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="th"><body>{children}</body></html>;
}
