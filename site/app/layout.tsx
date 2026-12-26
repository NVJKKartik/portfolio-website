import type { Metadata, Viewport } from 'next';
import { Geist, Geist_Mono } from 'next/font/google';
import { profile } from '@/content/profile';
import './globals.css';

const geist = Geist({ subsets: ['latin'], variable: '--font-geist', display: 'swap' });
const mono = Geist_Mono({ subsets: ['latin'], variable: '--font-mono', display: 'swap' });

const title = profile.fullName;
export const metadata: Metadata = {
  metadataBase: new URL(profile.siteUrl),
  title: { default: title, template: `%s · ${profile.name}` },
  description: profile.description,
  authors: [{ name: profile.fullName, url: profile.siteUrl }],
  openGraph: { type: 'website', siteName: profile.fullName, title, description: profile.description },
  twitter: { card: 'summary_large_image' },
};

export const viewport: Viewport = { themeColor: '#f0f2f5' };

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="en" className={`${geist.variable} ${mono.variable}`}>
      {/* No children of our own in <head>: hosts add nodes there (Netlify injects a comment), and React
          fails hydration if they sit where it expects its own. */}
      <body>
        <a className="skip-link" href="#main">
          Skip to content
        </a>
        {children}
      </body>
    </html>
  );
}
