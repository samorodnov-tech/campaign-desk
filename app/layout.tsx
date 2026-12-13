import "@fontsource-variable/manrope";
import "./globals.css";

export const metadata = { title: "Campaign Desk", robots: { index: false, follow: false } };

export default function Layout({ children }: { children: React.ReactNode }) {
  return <html lang="ru"><body>{children}</body></html>;
}
