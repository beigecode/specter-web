import { useState, useEffect, useCallback } from 'react';
import { ArrowLeft, CreditCard, Mail, DollarSign, Loader2, CheckCircle, AlertCircle, Clock, RefreshCw, Copy, ExternalLink } from 'lucide-react';
import { calculateTotalCost, validateCardAmount, validateEmail, getTimeRemaining, type CardType, type OrderStatus } from '../../core/starpay';

interface Props {
  onBack: () => void;
}

interface SavedOrder {
  orderId: string;
  amount: number;
  cardType: CardType;
  email: string;
  status: OrderStatus;
  createdAt: string;
  paymentAddress?: string;
  paymentAmountSol?: number;
  txSignature?: string;
  expiresAt?: string;
}

interface OrderResponse {
  orderId: string;
  status: OrderStatus;
  payment: {
    address: string;
    amountSol: number;
    solPrice: number;
  };
  pricing: {
    cardValue: number;
    starpayFeePercent: number;
    starpayFee: number;
    total: number;
  };
  feeTier: string;
  expiresAt: string;
}

type ViewState = 'form' | 'confirm' | 'payment' | 'processing' | 'success' | 'error';

export function CardView({ onBack }: Props) {
  const [viewState, setViewState] = useState<ViewState>('form');
  const [, setHasApiKey] = useState(false);
  const [apiKeyInput, setApiKeyInput] = useState('');
  const [showApiKeySetup, setShowApiKeySetup] = useState(false);
  const [savingApiKey, setSavingApiKey] = useState(false);
  const [apiKeyError, setApiKeyError] = useState<string | null>(null);
  
  // Form state
  const [amount, setAmount] = useState('50');
  const [cardType, setCardType] = useState<CardType>('visa');
  const [email, setEmail] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  
  // Order state (new)
  const [currentOrder, setCurrentOrder] = useState<OrderResponse | null>(null);
  const [timeRemaining, setTimeRemaining] = useState<number>(0);
  const [copied, setCopied] = useState(false);
  
  // Result state
  const [orderId, setOrderId] = useState<string | null>(null);
  const [txSignature, setTxSignature] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  
  // History state
  const [savedCards, setSavedCards] = useState<SavedOrder[]>([]);
  const [showHistory, setShowHistory] = useState(false);
  const [loadingHistory, setLoadingHistory] = useState(false);
  
  // Payment state
  const [isPaying, setIsPaying] = useState(false);

  useEffect(() => {
    checkApiKeyStatus();
    loadSavedCards();
  }, []);

  // Countdown timer for order expiration
  useEffect(() => {
    if (currentOrder?.expiresAt && viewState === 'payment') {
      const timer = setInterval(() => {
        const remaining = getTimeRemaining(currentOrder.expiresAt);
        setTimeRemaining(remaining);
        
        if (remaining <= 0) {
          clearInterval(timer);
          setError('Order expired. Please create a new order.');
          setViewState('error');
        }
      }, 1000);
      
      return () => clearInterval(timer);
    }
  }, [currentOrder?.expiresAt, viewState]);

  // Poll for order status after payment
  const pollOrderStatus = useCallback(async (orderId: string) => {
    try {
      const response = await chrome.runtime.sendMessage({
        type: 'STARPAY_GET_ORDER_STATUS',
        orderId,
      });
      
      if (response?.status === 'completed') {
        setViewState('success');
        loadSavedCards();
        return true;
      } else if (response?.status === 'failed') {
        setError('Card creation failed. Please contact support.');
        setViewState('error');
        return true;
      } else if (response?.status === 'expired') {
        setError('Order expired before payment was confirmed.');
        setViewState('error');
        return true;
      }
      return false;
    } catch (err) {
      console.error('Failed to check order status:', err);
      return false;
    }
  }, []);

  // Poll status after payment sent
  useEffect(() => {
    if (viewState === 'processing' && orderId) {
      const pollInterval = setInterval(async () => {
        const done = await pollOrderStatus(orderId);
        if (done) {
          clearInterval(pollInterval);
        }
      }, 15000); // Poll every 15 seconds
      
      // Initial check
      pollOrderStatus(orderId);
      
      return () => clearInterval(pollInterval);
    }
  }, [viewState, orderId, pollOrderStatus]);

  async function checkApiKeyStatus() {
    try {
      const response = await chrome.runtime.sendMessage({ type: 'STARPAY_GET_CONFIG' });
      setHasApiKey(response?.hasApiKey || false);
      if (!response?.hasApiKey) {
        setShowApiKeySetup(true);
      }
    } catch (err) {
      console.error('Failed to check Starpay config:', err);
    }
  }

  async function loadSavedCards() {
    setLoadingHistory(true);
    try {
      const response = await chrome.runtime.sendMessage({ type: 'STARPAY_GET_SAVED_CARDS' });
      setSavedCards(response?.cards || []);
    } catch (err) {
      console.error('Failed to load saved cards:', err);
    }
    setLoadingHistory(false);
  }

  async function handleSaveApiKey() {
    if (!apiKeyInput.trim()) return;
    
    setSavingApiKey(true);
    setApiKeyError(null);
    
    try {
      console.log('[Starpay] Saving API key...');
      const response = await chrome.runtime.sendMessage({ 
        type: 'STARPAY_SET_API_KEY', 
        apiKey: apiKeyInput.trim() 
      });
      console.log('[Starpay] Save response:', response);
      
      if (response?.success) {
        setHasApiKey(true);
        setShowApiKeySetup(false);
        setApiKeyInput('');
      } else if (response?.error) {
        setApiKeyError(response.error);
      } else {
        setApiKeyError('Failed to save API key. Please try again.');
      }
    } catch (err) {
      console.error('[Starpay] Failed to save API key:', err);
      setApiKeyError((err as Error).message || 'Connection error');
    } finally {
      setSavingApiKey(false);
    }
  }

  function validateForm(): boolean {
    setFormError(null);
    
    const amountNum = parseFloat(amount);
    if (isNaN(amountNum)) {
      setFormError('Please enter a valid amount');
      return false;
    }
    
    const amountValidation = validateCardAmount(amountNum);
    if (!amountValidation.valid) {
      setFormError(amountValidation.error || 'Invalid amount');
      return false;
    }
    
    if (!validateEmail(email)) {
      setFormError('Please enter a valid email address');
      return false;
    }
    
    return true;
  }

  function handleProceed() {
    if (validateForm()) {
      setViewState('confirm');
    }
  }

  async function handleCreateOrder() {
    setViewState('processing');
    setError(null);
    
    try {
      const response = await chrome.runtime.sendMessage({
        type: 'STARPAY_CREATE_ORDER',
        request: {
          amount: parseFloat(amount),
          cardType,
          email,
        },
      });
      
      if (response?.orderId && response?.payment) {
        setCurrentOrder(response);
        setOrderId(response.orderId);
        setTimeRemaining(getTimeRemaining(response.expiresAt));
        setViewState('payment');
        loadSavedCards();
      } else if (response?.error) {
        setError(response.message || response.error || 'Failed to create order');
        setViewState('error');
      } else {
        setError('Failed to create order');
        setViewState('error');
      }
    } catch (err) {
      setError((err as Error).message || 'Failed to create order');
      setViewState('error');
    }
  }

  async function handlePayOrder() {
    if (!currentOrder) return;
    
    setIsPaying(true);
    setError(null);
    
    try {
      const response = await chrome.runtime.sendMessage({
        type: 'STARPAY_PAY_ORDER',
        orderId: currentOrder.orderId,
        paymentAddress: currentOrder.payment.address,
        amountSol: currentOrder.payment.amountSol,
      });
      
      if (response?.success) {
        setTxSignature(response.signature);
        setViewState('processing');
      } else {
        setError(response?.error || 'Payment failed');
      }
    } catch (err) {
      setError((err as Error).message || 'Payment failed');
    } finally {
      setIsPaying(false);
    }
  }

  async function refreshOrderStatus(orderId: string) {
    try {
      const response = await chrome.runtime.sendMessage({
        type: 'STARPAY_GET_ORDER_STATUS',
        orderId,
      });
      if (response?.status) {
        loadSavedCards();
      }
    } catch (err) {
      console.error('Failed to refresh order status:', err);
    }
  }

  function copyToClipboard(text: string) {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  function formatTime(seconds: number): string {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  }

  function resetForm() {
    setViewState('form');
    setAmount('50');
    setEmail('');
    setOrderId(null);
    setCurrentOrder(null);
    setTxSignature(null);
    setError(null);
    setFormError(null);
    setTimeRemaining(0);
  }

  const costBreakdown = calculateTotalCost(parseFloat(amount) || 0);

  function getStatusIcon(status: OrderStatus) {
    switch (status) {
      case 'completed':
        return <CheckCircle className="w-3.5 h-3.5 text-ink" />;
      case 'processing':
        return <Loader2 className="w-3.5 h-3.5 text-muted animate-spin" />;
      case 'pending':
        return <Clock className="w-3.5 h-3.5 text-muted" />;
      case 'failed':
      case 'expired':
        return <AlertCircle className="w-3.5 h-3.5 text-muted" />;
      default:
        return <Clock className="w-3.5 h-3.5 text-muted" />;
    }
  }

  // API Key Setup View
  if (showApiKeySetup) {
    return (
      <div className="flex h-full min-h-[500px] flex-col bg-paper text-ink">
        {/* Header */}
        <div className="flex items-center gap-3 border-b border-hairline px-4 py-3">
          <button onClick={onBack} className="p-1 text-muted hover:text-ink transition-colors">
            <ArrowLeft className="w-4 h-4" />
          </button>
          <span className="text-sm font-medium tracking-wide">STARPAY SETUP</span>
        </div>

        <div className="flex-1 p-6">
          <div className="text-center mb-6">
            <div className="w-16 h-16 mx-auto border border-hairline rounded-full flex items-center justify-center mb-4">
              <CreditCard className="w-6 h-6 opacity-60" />
            </div>
            <h2 className="text-lg font-medium">Connect Starpay</h2>
            <p className="text-xs text-muted mt-2 leading-relaxed">
              Issue virtual Visa & Mastercard gift cards instantly. Enter your API key to get started.
            </p>
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-xs text-muted uppercase tracking-wider mb-2">
                API Key
              </label>
              <input
                type="text"
                value={apiKeyInput}
                onChange={(e) => setApiKeyInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSaveApiKey()}
                placeholder="Enter your Starpay API key"
                className="w-full px-3 py-2.5 text-sm font-mono border border-hairline rounded-lg bg-transparent focus:border-muted"
                autoFocus
              />
              <p className="text-xs text-muted mt-1.5">
                {apiKeyInput.length > 0 ? `${apiKeyInput.length} characters` : 'Paste your key above'}
              </p>
            </div>

            {apiKeyError && (
              <div className="flex items-center gap-2 text-xs border border-hairline rounded-lg p-3">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                <span>{apiKeyError}</span>
              </div>
            )}

            <button
              onClick={handleSaveApiKey}
              disabled={!apiKeyInput.trim() || savingApiKey}
              className="w-full py-3 text-sm font-medium uppercase tracking-wider btn-primary rounded-lg disabled:opacity-50 flex items-center justify-center gap-2"
            >
              {savingApiKey ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Connecting...
                </>
              ) : (
                'Connect'
              )}
            </button>

            <p className="text-xs text-muted text-center leading-relaxed">
              Get your API key at{' '}
              <a 
                href="https://www.starpay.cards/api-dashboard" 
                target="_blank" 
                rel="noopener noreferrer"
                className="underline underline-offset-2 hover:text-ink"
              >
                starpay.cards/api-dashboard
              </a>
            </p>
          </div>
        </div>
      </div>
    );
  }

  // Payment View (NEW) - Show payment address and amount
  if (viewState === 'payment' && currentOrder) {
    return (
      <div className="flex h-full min-h-[500px] flex-col bg-paper text-ink">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-hairline px-4 py-3">
          <div className="flex items-center gap-3">
            <button onClick={resetForm} className="p-1 text-muted hover:text-ink transition-colors">
              <ArrowLeft className="w-4 h-4" />
            </button>
            <span className="text-sm font-medium tracking-wide">SEND PAYMENT</span>
          </div>
          <div className={`text-xs font-mono ${timeRemaining < 300 ? 'text-red-500' : 'text-muted'}`}>
            {formatTime(timeRemaining)}
          </div>
        </div>

        <div className="flex-1 p-6 overflow-y-auto no-scrollbar">
          <div className="text-center mb-6">
            <div className="w-16 h-16 mx-auto border border-ink rounded-full flex items-center justify-center mb-4">
              <span className="text-2xl font-mono font-bold">SOL</span>
            </div>
            <h2 className="text-2xl font-mono font-medium">{currentOrder.payment.amountSol.toFixed(4)} SOL</h2>
            <p className="text-xs text-muted mt-1">
              ${currentOrder.pricing.total.toFixed(2)} @ ${currentOrder.payment.solPrice.toFixed(2)}/SOL
            </p>
          </div>

          {/* Payment Address */}
          <div className="border border-hairline rounded-lg p-4 mb-4">
            <p className="text-xs text-muted uppercase tracking-wider mb-2">Send SOL to</p>
            <div className="flex items-center gap-2">
              <code className="flex-1 text-xs font-mono break-all bg-ink/5 p-2 rounded">
                {currentOrder.payment.address}
              </code>
              <button 
                onClick={() => copyToClipboard(currentOrder.payment.address)}
                className="p-2 text-muted hover:text-ink transition-colors"
              >
                {copied ? <CheckCircle className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {/* Order Summary */}
          <div className="border border-hairline rounded-lg p-4 mb-4">
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-muted">Card Value</span>
                <span className="font-mono">${currentOrder.pricing.cardValue.toFixed(2)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted">Fee ({currentOrder.pricing.starpayFeePercent}%)</span>
                <span className="font-mono">${currentOrder.pricing.starpayFee.toFixed(2)}</span>
              </div>
              <div className="flex justify-between border-t border-hairline pt-2">
                <span className="font-medium">Total</span>
                <span className="font-mono font-medium">${currentOrder.pricing.total.toFixed(2)}</span>
              </div>
            </div>
          </div>

          {/* Card Details */}
          <div className="border border-hairline rounded-lg p-4 mb-4">
            <div className="flex items-center gap-3">
              <CreditCard className="w-4 h-4 text-muted" />
              <div className="flex-1">
                <p className="text-xs text-muted">Virtual {cardType.toUpperCase()}</p>
                <p className="text-sm font-mono">{email}</p>
              </div>
            </div>
          </div>

          {error && (
            <div className="flex items-center gap-2 text-xs border border-red-200 bg-red-50 text-red-700 rounded-lg p-3 mb-4">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <p className="text-xs text-muted text-center mb-4">
            Click below to send SOL from your wallet. The card will be issued once payment is confirmed.
          </p>
        </div>

        {/* Footer */}
        <div className="border-t border-hairline p-4 space-y-2">
          <button
            onClick={handlePayOrder}
            disabled={isPaying || timeRemaining <= 0}
            className="w-full py-3 text-sm font-medium uppercase tracking-wider btn-primary rounded-lg disabled:opacity-50 flex items-center justify-center gap-2"
          >
            {isPaying ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Sending...
              </>
            ) : (
              `Pay ${currentOrder.payment.amountSol.toFixed(4)} SOL`
            )}
          </button>
          <button
            onClick={resetForm}
            className="w-full py-2 text-xs font-medium uppercase tracking-wider text-muted hover:text-ink transition-colors"
          >
            Cancel Order
          </button>
        </div>
      </div>
    );
  }

  // Processing View - Waiting for payment confirmation
  if (viewState === 'processing') {
    return (
      <div className="flex h-full min-h-[500px] flex-col bg-paper text-ink">
        <div className="flex-1 flex items-center justify-center p-6">
          <div className="text-center">
            <Loader2 className="w-12 h-12 mx-auto animate-spin opacity-60 mb-4" />
            <h2 className="text-lg font-medium mb-2">Processing Payment</h2>
            <p className="text-sm text-muted mb-4">Waiting for confirmation...</p>
            {txSignature && (
              <a
                href={`https://explorer.solana.com/tx/${txSignature}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-xs text-muted hover:text-ink"
              >
                <span className="font-mono">{txSignature.slice(0, 8)}...{txSignature.slice(-8)}</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            )}
          </div>
        </div>
      </div>
    );
  }

  // Success View
  if (viewState === 'success') {
    return (
      <div className="flex h-full min-h-[500px] flex-col bg-paper text-ink">
        {/* Header */}
        <div className="flex items-center gap-3 border-b border-hairline px-4 py-3">
          <button onClick={onBack} className="p-1 text-muted hover:text-ink transition-colors">
            <ArrowLeft className="w-4 h-4" />
          </button>
          <span className="text-sm font-medium tracking-wide">CARD ISSUED</span>
        </div>

        <div className="flex-1 p-6">
          <div className="text-center mb-6">
            <div className="w-16 h-16 mx-auto border border-ink rounded-full flex items-center justify-center mb-4">
              <CheckCircle className="w-8 h-8" />
            </div>
            <h2 className="text-lg font-medium">Card Created!</h2>
            <p className="text-xs text-muted mt-2">
              Card details will be sent to {email}
            </p>
          </div>

          <div className="border border-hairline rounded-lg p-4 mb-6">
            <div className="space-y-3">
              <div className="flex justify-between text-sm">
                <span className="text-muted">Order ID</span>
                <span className="font-mono text-xs">{orderId?.slice(0, 16)}...</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted">Type</span>
                <span className="capitalize">{cardType}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted">Value</span>
                <span className="font-mono">${parseFloat(amount).toFixed(2)}</span>
              </div>
              {txSignature && (
                <div className="flex justify-between text-sm border-t border-hairline pt-3">
                  <span className="text-muted">Transaction</span>
                  <a
                    href={`https://explorer.solana.com/tx/${txSignature}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-mono hover:underline"
                  >
                    {txSignature.slice(0, 8)}...
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              )}
            </div>
          </div>

          <div className="space-y-3">
            <button
              onClick={resetForm}
              className="w-full py-3 text-sm font-medium uppercase tracking-wider btn-primary rounded-lg"
            >
              Issue Another Card
            </button>
            <button
              onClick={onBack}
              className="w-full py-3 text-sm font-medium uppercase tracking-wider btn-secondary rounded-lg"
            >
              Back to Wallet
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Error View
  if (viewState === 'error') {
    return (
      <div className="flex h-full min-h-[500px] flex-col bg-paper text-ink">
        {/* Header */}
        <div className="flex items-center gap-3 border-b border-hairline px-4 py-3">
          <button onClick={onBack} className="p-1 text-muted hover:text-ink transition-colors">
            <ArrowLeft className="w-4 h-4" />
          </button>
          <span className="text-sm font-medium tracking-wide">ERROR</span>
        </div>

        <div className="flex-1 p-6">
          <div className="text-center mb-6">
            <div className="w-16 h-16 mx-auto border border-hairline rounded-full flex items-center justify-center mb-4">
              <AlertCircle className="w-8 h-8 opacity-60" />
            </div>
            <h2 className="text-lg font-medium">Order Failed</h2>
            <p className="text-xs text-muted mt-2">{error}</p>
          </div>

          <div className="space-y-3">
            <button
              onClick={resetForm}
              className="w-full py-3 text-sm font-medium uppercase tracking-wider btn-primary rounded-lg"
            >
              Try Again
            </button>
            <button
              onClick={onBack}
              className="w-full py-3 text-sm font-medium uppercase tracking-wider btn-secondary rounded-lg"
            >
              Back to Wallet
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Confirm View
  if (viewState === 'confirm') {
    return (
      <div className="flex h-full min-h-[500px] flex-col bg-paper text-ink">
        {/* Header */}
        <div className="flex items-center gap-3 border-b border-hairline px-4 py-3">
          <button onClick={() => setViewState('form')} className="p-1 text-muted hover:text-ink transition-colors">
            <ArrowLeft className="w-4 h-4" />
          </button>
          <span className="text-sm font-medium tracking-wide">CONFIRM ORDER</span>
        </div>

        <div className="flex-1 p-6">
          <div className="text-center mb-6">
            <div className={`w-20 h-12 mx-auto border border-hairline rounded-lg flex items-center justify-center mb-4 ${cardType === 'visa' ? 'bg-ink/5' : 'bg-ink/10'}`}>
              <span className="text-xs font-medium uppercase tracking-wider">{cardType}</span>
            </div>
            <h2 className="text-2xl font-mono font-medium">${parseFloat(amount).toFixed(2)}</h2>
            <p className="text-xs text-muted mt-1">Virtual Gift Card</p>
          </div>

          <div className="border border-hairline rounded-lg p-4 mb-6">
            <div className="space-y-3">
              <div className="flex justify-between text-sm">
                <span className="text-muted">Card Value</span>
                <span className="font-mono">${costBreakdown.cardValue.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted">Fee ({costBreakdown.starpayFeePercent}% {costBreakdown.feeTier})</span>
                <span className="font-mono">${costBreakdown.starpayFee.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-sm border-t border-hairline pt-3">
                <span className="font-medium">Total</span>
                <span className="font-mono font-medium">${costBreakdown.total.toFixed(2)}</span>
              </div>
            </div>
          </div>

          <div className="border border-hairline rounded-lg p-4 mb-6">
            <div className="flex items-center gap-3">
              <Mail className="w-4 h-4 text-muted" />
              <div>
                <p className="text-xs text-muted">Deliver to</p>
                <p className="text-sm font-mono">{email}</p>
              </div>
            </div>
          </div>

          <p className="text-xs text-muted text-center mb-4">
            You will pay with SOL from your wallet. Current SOL price will be shown on the next screen.
          </p>

          <div className="space-y-3">
            <button
              onClick={handleCreateOrder}
              className="w-full py-3 text-sm font-medium uppercase tracking-wider btn-primary rounded-lg"
            >
              Create Order
            </button>
            <button
              onClick={() => setViewState('form')}
              className="w-full py-3 text-sm font-medium uppercase tracking-wider btn-secondary rounded-lg"
            >
              Edit Details
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Form View (default)
  return (
    <div className="flex h-full min-h-[500px] flex-col bg-paper text-ink">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-hairline px-4 py-3">
        <div className="flex items-center gap-3">
          <button onClick={onBack} className="p-1 text-muted hover:text-ink transition-colors">
            <ArrowLeft className="w-4 h-4" />
          </button>
          <span className="text-sm font-medium tracking-wide">VIRTUAL CARD</span>
        </div>
        <button 
          onClick={() => setShowHistory(!showHistory)}
          className="text-xs text-muted hover:text-ink transition-colors"
        >
          {showHistory ? 'New Card' : 'History'}
        </button>
      </div>

      {showHistory ? (
        // History View
        <div className="flex-1 p-4 overflow-y-auto no-scrollbar">
          <div className="flex items-center justify-between mb-4">
            <span className="text-xs text-muted uppercase tracking-wider">Recent Orders</span>
            <button 
              onClick={loadSavedCards}
              className="p-1 text-muted hover:text-ink transition-colors"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loadingHistory ? 'animate-spin' : ''}`} />
            </button>
          </div>
          
          {savedCards.length === 0 ? (
            <div className="text-center text-sm text-muted py-8">
              No orders yet
            </div>
          ) : (
            <div className="space-y-2">
              {savedCards.map((order) => (
                <div 
                  key={order.orderId}
                  className="border border-hairline rounded-lg p-3 hover:border-muted transition-colors"
                >
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-medium uppercase">{order.cardType}</span>
                      <span className="font-mono text-sm">${order.amount.toFixed(2)}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      {getStatusIcon(order.status)}
                      <span className="text-xs text-muted capitalize">{order.status}</span>
                    </div>
                  </div>
                  <div className="flex items-center justify-between text-xs text-muted">
                    <span className="font-mono">{order.orderId.slice(0, 16)}...</span>
                    {order.status === 'pending' || order.status === 'processing' ? (
                      <button 
                        onClick={() => refreshOrderStatus(order.orderId)}
                        className="hover:text-ink"
                      >
                        Refresh
                      </button>
                    ) : null}
                  </div>
                  {order.txSignature && (
                    <div className="mt-2 pt-2 border-t border-hairline">
                      <a
                        href={`https://explorer.solana.com/tx/${order.txSignature}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs text-muted hover:text-ink"
                      >
                        <span className="font-mono">{order.txSignature.slice(0, 8)}...</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      ) : (
        // Form View
        <div className="flex-1 p-6 overflow-y-auto no-scrollbar">
          <div className="text-center mb-6">
            <div className="w-16 h-16 mx-auto border border-hairline rounded-full flex items-center justify-center mb-3">
              <CreditCard className="w-6 h-6 opacity-60" />
            </div>
            <p className="text-xs text-muted">Issue instant virtual gift cards</p>
          </div>

          <div className="space-y-4">
            {/* Amount Input */}
            <div>
              <label className="block text-xs text-muted uppercase tracking-wider mb-2">
                Card Value (USD)
              </label>
              <div className="relative">
                <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted" />
                <input
                  type="number"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  min="5"
                  max="10000"
                  step="1"
                  placeholder="50"
                  className="w-full pl-9 pr-4 py-2.5 text-sm font-mono border border-hairline rounded-lg bg-transparent focus:border-muted"
                />
              </div>
              <p className="text-xs text-muted mt-1.5">$5 - $10,000</p>
            </div>

            {/* Card Type */}
            <div>
              <label className="block text-xs text-muted uppercase tracking-wider mb-2">
                Card Type
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() => setCardType('visa')}
                  className={`py-3 text-sm font-medium uppercase tracking-wider border rounded-lg transition-colors ${
                    cardType === 'visa'
                      ? 'border-ink bg-ink text-paper'
                      : 'border-hairline hover:border-muted'
                  }`}
                >
                  Visa
                </button>
                <button
                  onClick={() => setCardType('mastercard')}
                  className={`py-3 text-sm font-medium uppercase tracking-wider border rounded-lg transition-colors ${
                    cardType === 'mastercard'
                      ? 'border-ink bg-ink text-paper'
                      : 'border-hairline hover:border-muted'
                  }`}
                >
                  Mastercard
                </button>
              </div>
            </div>

            {/* Email */}
            <div>
              <label className="block text-xs text-muted uppercase tracking-wider mb-2">
                Delivery Email
              </label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="recipient@example.com"
                  className="w-full pl-9 pr-4 py-2.5 text-sm border border-hairline rounded-lg bg-transparent focus:border-muted"
                />
              </div>
              <p className="text-xs text-muted mt-1.5">Card details sent here</p>
            </div>

            {/* Error Display */}
            {formError && (
              <div className="flex items-center gap-2 text-xs text-muted border border-hairline rounded-lg p-3">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                <span>{formError}</span>
              </div>
            )}

            {/* Cost Preview */}
            {parseFloat(amount) >= 5 && (
              <div className="border border-hairline rounded-lg p-3 mt-2">
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-muted">Fee ({costBreakdown.starpayFeePercent}% {costBreakdown.feeTier})</span>
                  <span className="font-mono">${costBreakdown.starpayFee.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-xs">
                  <span className="text-muted">Total (paid in SOL)</span>
                  <span className="font-mono">${costBreakdown.total.toFixed(2)}</span>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Footer */}
      {!showHistory && (
        <div className="border-t border-hairline p-4">
          <button
            onClick={handleProceed}
            disabled={!email || parseFloat(amount) < 5}
            className="w-full py-3 text-sm font-medium uppercase tracking-wider btn-primary rounded-lg disabled:opacity-50"
          >
            Continue
          </button>
        </div>
      )}
    </div>
  );
}
