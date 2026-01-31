import { WalletProviders } from './WalletProviders';

export const metadata = {
  title: 'Token Wizard | Privacy-First Token Deployment',
  description: 'Deploy Pump.fun tokens with privacy protection using Privacy Cash',
};

export default function WizardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <WalletProviders>{children}</WalletProviders>;
}
