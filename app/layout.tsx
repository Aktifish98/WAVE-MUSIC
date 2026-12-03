import type { Metadata, Viewport } from "next";
import "./globals.css";
export const metadata: Metadata = {
  title: "Wave Music",
  description: "Temukan musik dan putar melalui YouTube.",
  applicationName: "Wave Music",
  appleWebApp: { capable: true, statusBarStyle: "black-translucent", title: "Wave" }
};
export const viewport: Viewport = { themeColor: "#080a08", width: "device-width", initialScale: 1 };
export default function RootLayout({ children }: Readonly<{children: React.ReactNode}>) {
  return <html lang="id"><body>{children}</body></html>;
}