import './globals.css';
import type { Metadata } from 'next';
import { Inter, Playfair_Display } from 'next/font/google';
import { StoreProviders } from '@/lib/store';
import { Toaster } from '@/components/ui/toaster';

const inter = Inter({ subsets: ['latin'], variable: '--font-inter' });
const playfair = Playfair_Display({ subsets: ['latin'], variable: '--font-playfair' });

export const metadata: Metadata = {
  title: 'DRESSIFY — Your Style. Your Identity.',
  description:
    'Premium Indian fashion e-commerce with AI-powered style recommendations. Ethnic and contemporary wear for men and women.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={`${inter.variable} ${playfair.variable}`}>
      <body className="font-sans">
        <StoreProviders>
          {children}
          <Toaster />
        </StoreProviders>
      </body>
    </html>
  );
}
