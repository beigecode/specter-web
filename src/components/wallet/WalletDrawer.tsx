"use client";

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X } from 'lucide-react';
import { useWallet } from '@/src/lib/wallet/WalletContext';
import { CreateWalletView } from './views/CreateWalletView';
import { UnlockView } from './views/UnlockView';
import { MainWalletView } from './views/MainWalletView';
import { SendView } from './views/SendView';
import { ReceiveView } from './views/ReceiveView';
import { HistoryView } from './views/HistoryView';
import { CardView } from './views/CardView';

// ============================================================================
// Types
// ============================================================================

export type WalletView = 
  | 'create' 
  | 'unlock' 
  | 'main' 
  | 'send' 
  | 'receive' 
  | 'history' 
  | 'card';

interface WalletDrawerProps {
  isOpen: boolean;
  onClose: () => void;
}

// ============================================================================
// Component
// ============================================================================

export function WalletDrawer({ isOpen, onClose }: WalletDrawerProps) {
  const { status } = useWallet();
  const [currentView, setCurrentView] = useState<WalletView>('main');

  // Reset view when drawer opens based on wallet status
  useEffect(() => {
    if (isOpen) {
      if (status === 'no-wallet') {
        setCurrentView('create');
      } else if (status === 'locked') {
        setCurrentView('unlock');
      } else {
        setCurrentView('main');
      }
    }
  }, [isOpen, status]);

  // Handle navigation
  const navigate = (view: WalletView) => {
    setCurrentView(view);
  };

  const goBack = () => {
    if (currentView === 'send' || currentView === 'receive' || currentView === 'history' || currentView === 'card') {
      setCurrentView('main');
    }
  };

  // Render current view
  const renderView = () => {
    switch (currentView) {
      case 'create':
        return <CreateWalletView onSuccess={() => setCurrentView('main')} />;
      case 'unlock':
        return <UnlockView onSuccess={() => setCurrentView('main')} />;
      case 'main':
        return <MainWalletView onNavigate={navigate} />;
      case 'send':
        return <SendView onBack={goBack} />;
      case 'receive':
        return <ReceiveView onBack={goBack} />;
      case 'history':
        return <HistoryView onBack={goBack} />;
      case 'card':
        return <CardView onBack={goBack} />;
      default:
        return <MainWalletView onNavigate={navigate} />;
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm"
            onClick={onClose}
          />

          {/* Drawer */}
          <motion.div
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', damping: 30, stiffness: 300 }}
            className="fixed inset-x-0 bottom-0 z-50 max-h-[92vh] overflow-hidden rounded-t-3xl bg-paper shadow-2xl"
          >
            {/* Drag handle */}
            <div className="sticky top-0 z-10 flex justify-center py-2 bg-paper">
              <div className="h-1 w-12 rounded-full bg-hairline" />
            </div>

            {/* Close button */}
            <button
              onClick={onClose}
              className="absolute right-4 top-4 z-10 p-2 rounded-full hover:bg-ink/5 transition-colors"
            >
              <X className="w-5 h-5 text-muted" />
            </button>

            {/* Content */}
            <div className="max-h-[88vh] overflow-y-auto no-scrollbar pb-safe">
              <div className="max-w-[420px] mx-auto">
                {renderView()}
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
