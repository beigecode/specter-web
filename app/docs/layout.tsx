import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Documentation | Specter',
  description: 'Learn how to use Specter for private token launches on Solana. Zero-knowledge privacy for deployer wallets.',
};

export default function DocsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
