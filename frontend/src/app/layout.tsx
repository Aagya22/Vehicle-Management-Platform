import type { Metadata } from 'next';
import './globals.css';
import AppProviders from '../providers/AppProviders';

export const metadata: Metadata = {
  title: 'Vehicle Management Platform',
  description: 'Manage your vehicles, documents, expenses, and maintenance.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  );
}