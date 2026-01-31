import { WalletProviders } from '../wizard/WalletProviders';

export const metadata = {
  title: 'Fund Recovery | Specter',
  description: 'Recover funds from your Privacy Cash pool or shield wallet',
};

export default function RecoverLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <WalletProviders>{children}</WalletProviders>;
}
