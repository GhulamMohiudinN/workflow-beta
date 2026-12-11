import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { ReduxProvider } from "./store/provider";
import { Toaster } from "../components/Toast";
import { HtmlLang } from "../i18n";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata = {
  title: "Iris Monde",
  description: "Iris Monde Workspace",
  // Tab icon and home-screen icons come from app/favicon.ico, app/icon.png and
  // app/apple-icon.png (Next adds the <link> tags). The manifest is app/manifest.js.
  appleWebApp: { title: "Iris Monde", statusBarStyle: "default" },
};

// Colours the installed app's title bar to match the brand.
export const viewport = {
  themeColor: "#01114c",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className={`${geistSans.variable} ${geistMono.variable}`} suppressHydrationWarning>
        <HtmlLang />
        <ReduxProvider>
          {children}
          <Toaster />
        </ReduxProvider>
      </body>
    </html>
  );
}
