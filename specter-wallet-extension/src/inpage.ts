// ============================================================================
// Specter Wallet - Inpage Script
// Provides window.specter provider interface
// DOES NOT clobber window.solana - respects Phantom and other wallets
// ============================================================================

export {};

interface SpecterProvider {
  isSpecter: boolean;
  name: string;
  isConnected: boolean;
  publicKey: string | null;
  connect(): Promise<{ publicKey: string }>;
  disconnect(): Promise<void>;
  signTransaction(transaction: unknown): Promise<unknown>;
  signMessage(message: Uint8Array): Promise<{ signature: Uint8Array }>;
  request(args: { method: string; params?: unknown }): Promise<unknown>;
}

// Extend window type
declare global {
  interface Window {
    specter?: SpecterProvider;
    // DO NOT declare solana here - we don't touch it
  }
}

// Request counter for message correlation
let requestCounter = 0;
const pendingRequests = new Map<string, {
  resolve: (value: unknown) => void;
  reject: (error: Error) => void;
}>();

// Send message to content script and wait for response
function sendMessage(type: string, payload?: unknown): Promise<unknown> {
  return new Promise((resolve, reject) => {
    const requestId = `req_${++requestCounter}_${Date.now()}`;
    
    pendingRequests.set(requestId, { resolve, reject });

    window.postMessage({
      source: 'SPECTER_PAGE',
      type,
      payload,
      requestId,
    }, '*');

    // Timeout after 30 seconds
    setTimeout(() => {
      if (pendingRequests.has(requestId)) {
        pendingRequests.delete(requestId);
        reject(new Error('Request timeout'));
      }
    }, 30000);
  });
}

// Listen for responses from content script
window.addEventListener('message', (event) => {
  if (event.source !== window) return;
  if (!event.data || event.data.source !== 'SPECTER_EXTENSION') return;

  const { requestId, response, error } = event.data;

  if (requestId && pendingRequests.has(requestId)) {
    const { resolve, reject } = pendingRequests.get(requestId)!;
    pendingRequests.delete(requestId);

    if (error) {
      reject(new Error(error));
    } else {
      resolve(response);
    }
  }
});

// Create the Specter provider object
const specterProvider: SpecterProvider = {
  isSpecter: true,
  name: 'Specter',
  isConnected: false,
  publicKey: null,

  async connect() {
    const response = await sendMessage('CONNECT') as { publicKey: string };
    this.isConnected = true;
    this.publicKey = response.publicKey;
    return response;
  },

  async disconnect() {
    await sendMessage('DISCONNECT');
    this.isConnected = false;
    this.publicKey = null;
  },

  async signTransaction(transaction: unknown) {
    return sendMessage('SIGN_TRANSACTION', { transaction });
  },

  async signMessage(message: Uint8Array) {
    const response = await sendMessage('SIGN_MESSAGE', {
      message: Array.from(message),
    }) as { signature: number[] };
    return {
      signature: new Uint8Array(response.signature),
    };
  },

  async request({ method, params }: { method: string; params?: unknown }) {
    return sendMessage(method, params);
  },
};

// Make available as window.specter ONLY
// DO NOT touch window.solana - respect Phantom and other wallets
Object.defineProperty(window, 'specter', {
  value: specterProvider,
  writable: false,
  configurable: false,
});

console.log('Specter Wallet provider injected (window.specter)');
