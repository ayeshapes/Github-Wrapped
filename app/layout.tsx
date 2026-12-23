import type { Metadata } from 'next';
import localFont from 'next/font/local';
import { ThemeProvider } from '@/components/theme-provider';
import './globals.css';

// Latin subsets of the existing typefaces are bundled so a build never needs
// Google's font service. The OFL notices live alongside the font files.
const geistSans = localFont({
  src: './fonts/geist.woff2',
  variable: '--font-geist-sans',
  weight: '100 900',
  display: 'swap',
});

const geistMono = localFont({
  src: './fonts/geist-mono.woff2',
  variable: '--font-geist-mono',
  weight: '100 900',
  display: 'swap',
});

const spaceGrotesk = localFont({
  src: './fonts/space-grotesk.woff2',
  variable: '--font-space-grotesk',
  weight: '300 700',
  display: 'swap',
  preload: false,
});

export const metadata: Metadata = {
  title: 'GitHub Replay',
  description:
    "Replay your year on GitHub. See your contributions, streaks, languages, and standout projects from public activity.",
  metadataBase: new URL('https://github-wrapped.example.com'),
};

export const viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#f7eff3' },
    { media: '(prefers-color-scheme: dark)', color: '#130f15' },
  ],
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className={`${geistSans.variable} ${geistMono.variable} ${spaceGrotesk.variable} antialiased`}
      >
        <ThemeProvider>{children}</ThemeProvider>
      </body>
    </html>
  );
}
