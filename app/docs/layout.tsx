import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Documentation | Specter',
  description: 'Learn how Specter works — private token launches, instant NO-KYC debit cards with Apple Pay, and shielded claim links on Solana.',
};

export default function DocsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
