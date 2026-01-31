/**
 * Mocat Core - Privacy Cash Wizard
 * 
 * Central export for all mocat modules.
 */

// Types
export type {
  WizardStep,
  WizardStepStatus,
  WizardStepState,
  WizardState,
  WizardReceipts,
  FundingReceipt,
  ShieldReceipt,
  UnshieldReceipt,
  NoteRecord,
  NoteVaultSummary,
  QuoteReceipt,
  JupiterQuote,
  DeployerReceipt,
  DeployerWalletExport,
  TokenMetadata,
  PumpfunReceipt,
  CreateTokenParams,
  SubmitReceipt,
  JitoBundleResult,
  WalletAdapter,
  MocatConfig,
  ProgressCallback,
  WizardEvents,
} from './types';

// Config
export {
  config,
  LAMPORTS_PER_SOL,
  RENT_EXEMPT_MINIMUM,
  ESTIMATED_TX_FEE,
  JITO_TIP_ACCOUNT,
  DEFAULT_JITO_TIP,
  SOL_MINT,
  USDC_MINT,
  calculateProtocolFee,
  calculateNetAmount,
  getGasWalletPubkey,
  isMainnet,
  isMockMode,
  getRpcUrl,
} from './config';

// Note Vault
export {
  getNotes,
  getUnspentNotes,
  getNoteByCommitment,
  addNote,
  updateNoteStatus,
  markNoteSpent,
  deleteNote,
  clearNotes,
  getVaultBalance,
  exportNotes,
  importNotes,
  clearOldPendingNotes,
  getAllVaultKeys,
} from './noteVault';

// Privacy Cash Engine
export {
  PrivacyCashEngine,
  createPrivacyCashEngine,
} from './privacycash';

// Ephemeral Wallet
export {
  getEphemeralWallet,
  setEphemeralWallet,
  createEphemeralWallet,
  clearEphemeralWallet,
  exportPrivateKeyBase58,
  exportPrivateKeyJSON,
  exportWallet,
  getDeployerReceipt,
  importFromBase58,
  importFromJSON,
  generateCertificate,
  downloadCertificate,
  useEphemeralWallet,
} from './ephemeral';

// Jupiter
export {
  getJupiterQuote,
  checkBalance,
  buildSwapTransaction,
} from './jupiter';

// Pump.fun
export {
  uploadImage,
  uploadMetadata,
  buildCreateTransaction,
  signAndSendCreateTransaction,
  prepareTokenCreation,
  getPumpfunUrl,
  getSolscanTxUrl,
  getSolscanTokenUrl,
} from './pumpfun';

// Jito
export {
  submitJitoBundle,
  submitViaJito,
  submitDirect,
  submitTransaction,
} from './jito';

// Wizard Machine
export {
  WizardMachine,
  createWizardMachine,
  createInitialState,
  useWizardMachine,
} from './wizardMachine';

// Logger
export { logger } from './logger';
