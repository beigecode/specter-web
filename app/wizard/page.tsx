'use client';

import { useEffect, useMemo, useCallback } from 'react';
import { useWallet, useConnection } from '@solana/wallet-adapter-react';
import { 
  WizardShell,
  StepConnect,
  StepQuote,
  StepShield,
  StepDeployer,
  StepUnshield,
  StepPumpfun,
  StepSubmit,
  StepReceipt,
} from '@/src/components/wizard';
import { useWizardMachine } from '@/src/core/mocat';
import { GhostWriting } from '@/src/components/GhostWriting';

export default function WizardPage() {
  const { publicKey, signTransaction, connected } = useWallet();
  const { connection } = useConnection();
  const { state, machine } = useWizardMachine();

  // Initialize machine with wallet and connection
  useEffect(() => {
    if (connection) {
      machine.setConnection(connection);
    }
  }, [connection, machine]);

  useEffect(() => {
    if (publicKey && signTransaction) {
      machine.setWallet(publicKey, signTransaction);
    }
  }, [publicKey, signTransaction, machine]);

  // Auto-advance when wallet connects
  useEffect(() => {
    if (connected && publicKey && state.currentStep === 'connect') {
      machine.handleConnect();
    }
  }, [connected, publicKey, state.currentStep, machine]);

  // Step completion handlers
  const handleStepComplete = useCallback(() => {
    // Steps are auto-advanced by the machine
  }, []);

  const handleReset = useCallback(() => {
    machine.reset();
  }, [machine]);

  // Render current step
  const renderStep = () => {
    switch (state.currentStep) {
      case 'connect':
        return (
          <StepConnect 
            machine={machine} 
            onComplete={handleStepComplete}
          />
        );
      case 'quote':
        return (
          <StepQuote 
            machine={machine} 
            state={state}
            onComplete={handleStepComplete}
          />
        );
      case 'shield':
        return (
          <StepShield 
            machine={machine} 
            state={state}
            onComplete={handleStepComplete}
          />
        );
      case 'deployer':
        return (
          <StepDeployer 
            machine={machine} 
            state={state}
            onComplete={handleStepComplete}
          />
        );
      case 'unshield':
        return (
          <StepUnshield 
            machine={machine} 
            state={state}
            onComplete={handleStepComplete}
          />
        );
      case 'pumpfun':
        return (
          <StepPumpfun 
            machine={machine} 
            state={state}
            onComplete={handleStepComplete}
          />
        );
      case 'submit':
        return (
          <StepSubmit 
            machine={machine} 
            state={state}
            onComplete={handleStepComplete}
          />
        );
      case 'receipt':
        return (
          <StepReceipt 
            machine={machine} 
            state={state}
            onReset={handleReset}
          />
        );
      default:
        return null;
    }
  };

  return (
    <>
      <GhostWriting variant="minimal" />
      <WizardShell state={state}>
        {renderStep()}
      </WizardShell>
    </>
  );
}
