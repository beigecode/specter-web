import { WalletProviders } from '@/app/wizard/WalletProviders';

export const metadata = {
  title: 'Claim SOL | Specter Wallet',
  description: 'Claim your SOL with Specter Wallet - privacy-first Solana wallet',
};

export default function ClaimLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <WalletProviders>
      {children}
    </WalletProviders>
  );
}
