import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Silver Social Games — Banner Upload Agent',
  description: 'Local dry-run dashboard for the banner upload workflow.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="dark">
      <body className="min-h-screen bg-bg text-zinc-100 antialiased">{children}</body>
    </html>
  );
}
