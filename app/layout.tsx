import type { Metadata, Viewport } from "next";
import { Backdrop } from "@/components/backdrop";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "PulseCoach", template: "%s · PulseCoach" },
  description: "A text-based health accountability coach.",
  appleWebApp: { capable: true, title: "PulseCoach", statusBarStyle: "default" },
  icons: { icon: "/icons/icon-192.png", apple: "/icons/apple-touch-icon.png" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#ffd2b0",
};

// Runs before the app loads, so the browser's install offer isn't missed.
const INSTALL_SCRIPT = `
addEventListener("beforeinstallprompt", function (e) { e.preventDefault(); window.__installPrompt = e; dispatchEvent(new Event("installchange")); });
addEventListener("appinstalled", function () { window.__installPrompt = null; window.__installed = true; dispatchEvent(new Event("installchange")); });
if ("serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js").catch(function () {});
`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="font-sans">
        <script dangerouslySetInnerHTML={{ __html: INSTALL_SCRIPT }} />
        <Backdrop />
        {children}
      </body>
    </html>
  );
}
