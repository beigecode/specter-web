// ============================================================================
// Specter Wallet - Content Script
// Injected into web pages to provide window.specter provider
// DOES NOT clobber window.solana - respects other wallets
// ============================================================================

const SPECTER_PROVIDER_ID = 'specter-wallet-provider';

// Suppress storage errors from other extensions
const originalConsoleError = console.error;
console.error = (...args: unknown[]) => {
  const message = args[0]?.toString() || '';
  if (
    message.includes('FILE_ERROR_NO_SPACE') ||
    message.includes('QUOTA_BYTES') ||
    message.includes('WritableFileAppend')
  ) {
    return;
  }
  originalConsoleError.apply(console, args);
};

// Suppress unhandled promise rejections from other extensions
window.addEventListener('unhandledrejection', (event) => {
  const error = event.reason?.message || event.reason?.toString() || '';
  if (
    error.includes('FILE_ERROR_NO_SPACE') ||
    error.includes('QUOTA_BYTES') ||
    error.includes('WritableFileAppend')
  ) {
    event.preventDefault();
    return;
  }
});

// Inject provider script into page context
function injectProvider() {
  if (document.getElementById(SPECTER_PROVIDER_ID)) {
    return; // Already injected
  }

  const script = document.createElement('script');
  script.id = SPECTER_PROVIDER_ID;
  script.src = chrome.runtime.getURL('inpage.js');
  script.onload = () => script.remove();
  script.onerror = () => {
    console.error('Specter: Failed to load inpage.js');
    script.remove();
  };
  
  (document.head || document.documentElement).appendChild(script);
}

// Message relay between page and extension
window.addEventListener('message', async (event) => {
  if (event.source !== window) return;
  if (!event.data || event.data.source !== 'SPECTER_PAGE') return;

  const { type, payload, requestId } = event.data;

  try {
    // Forward to background script
    const response = await chrome.runtime.sendMessage({ type, ...payload });

    // Send response back to page
    window.postMessage({
      source: 'SPECTER_EXTENSION',
      requestId,
      response,
    }, '*');
  } catch (error) {
    window.postMessage({
      source: 'SPECTER_EXTENSION',
      requestId,
      error: error instanceof Error ? error.message : 'Unknown error',
    }, '*');
  }
});

// Inject provider when DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', injectProvider);
} else {
  injectProvider();
}

// Notify page that extension is available
window.postMessage({
  source: 'SPECTER_EXTENSION',
  type: 'EXTENSION_AVAILABLE',
}, '*');

console.log('Specter Wallet content script loaded');
