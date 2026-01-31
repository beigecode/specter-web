"use client";

import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  ArrowLeft, 
  CreditCard, 
  Mail, 
  DollarSign, 
  Loader2, 
  CheckCircle, 
  AlertCircle, 
  Clock, 
  RefreshCw, 
  Copy, 
  ExternalLink,
  Key
} from 'lucide-react';
import { useWallet } from '@/src/lib/wallet/WalletContext';
import { 
  createCardOrder, 
  getOrderStatus,
  validateCardAmount, 
  validateEmail, 
  calculateTotalCost,
  getTimeRemaining,
  type CreateOrderResponse,
  type CardType,
  type OrderStatus
} from '@/src/lib/wallet/starpay';
import { addSavedOrder, updateOrderStatus, getStarpaySettings, type SavedOrder } from '@/src/lib/wallet/vault';

interface Props {
  onBack: () => void;
}

type ViewState = 'setup' | 'form' | 'confirm' | 'payment' | 'processing' | 'success' | 'error';

export function CardView({ onBack }: Props) {
  const { starpaySettings, setStarpayApiKey, sendSol, refreshStarpaySettings, solBalance } = useWallet();
  
  const [viewState, setViewState] = useState<ViewState>('form');
  const [apiKeyInput, setApiKeyInput] = useState('');
  const [savingApiKey, setSavingApiKey] = useState(false);
  
  // Form state
  const [amount, setAmount] = useState('50');
  const [cardType, setCardType] = useState<CardType>('visa');
  const [email, setEmail] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  
  // Order state
  const [currentOrder, setCurrentOrder] = useState<CreateOrderResponse | null>(null);
  const [timeRemaining, setTimeRemaining] = useState<number>(0);
  const [copied, setCopied] = useState(false);
  
  // Result state
  const [orderId, setOrderId] = useState<string | null>(null);
  const [txSignature, setTxSignature] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  
  // History state
  const [savedOrders, setSavedOrders] = useState<SavedOrder[]>([]);
  const [showHistory, setShowHistory] = useState(false);
  const [isPaying, setIsPaying] = useState(false);

  useEffect(() => {
    if (!starpaySettings.apiKey) {
      setViewState('setup');
    }
    loadSavedOrders();
  }, [starpaySettings.apiKey]);

  // Countdown timer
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

  // Poll for order status
  const pollOrderStatus = useCallback(async (oid: string) => {
    if (!starpaySettings.apiKey) return false;
    
    try {
      const response = await getOrderStatus(oid, starpaySettings.apiKey);
      
      if ('status' in response) {
        if (response.status === 'completed') {
          updateOrderStatus(oid, 'completed');
          setViewState('success');
          loadSavedOrders();
          return true;
        } else if (response.status === 'failed') {
          updateOrderStatus(oid, 'failed');
          setError('Card creation failed. Please contact support.');
          setViewState('error');
          return true;
        } else if (response.status === 'expired') {
          updateOrderStatus(oid, 'expired');
          setError('Order expired before payment was confirmed.');
          setViewState('error');
          return true;
        }
      }
      return false;
    } catch (err) {
      console.error('Failed to check order status:', err);
      return false;
    }
  }, [starpaySettings.apiKey]);

  // Poll after payment
  useEffect(() => {
    if (viewState === 'processing' && orderId) {
      const pollInterval = setInterval(async () => {
        const done = await pollOrderStatus(orderId);
        if (done) {
          clearInterval(pollInterval);
        }
      }, 15000);
      
      pollOrderStatus(orderId);
      
      return () => clearInterval(pollInterval);
    }
  }, [viewState, orderId, pollOrderStatus]);

  const loadSavedOrders = () => {
    const settings = getStarpaySettings();
    setSavedOrders(settings.savedOrders || []);
  };

  const handleSaveApiKey = async () => {
    if (!apiKeyInput.trim()) return;
    
    setSavingApiKey(true);
    setStarpayApiKey(apiKeyInput.trim());
    setSavingApiKey(false);
    setApiKeyInput('');
    setViewState('form');
  };

  const validateForm = (): boolean => {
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
  };

  const handleProceed = () => {
    if (validateForm()) {
      setViewState('confirm');
    }
  };

  const handleCreateOrder = async () => {
    if (!starpaySettings.apiKey) return;
    
    setViewState('processing');
    setError(null);
    
    try {
      const response = await createCardOrder(
        { amount: parseFloat(amount), cardType, email },
        starpaySettings.apiKey
      );
      
      if ('orderId' in response && response.payment) {
        setCurrentOrder(response);
        setOrderId(response.orderId);
        setTimeRemaining(getTimeRemaining(response.expiresAt));
        
        // Save to history
        addSavedOrder({
          orderId: response.orderId,
          amount: parseFloat(amount),
          cardType,
          email,
          status: 'pending',
          createdAt: new Date().toISOString(),
          paymentAddress: response.payment.address,
          paymentAmountSol: response.payment.amountSol,
          expiresAt: response.expiresAt,
        });
        
        loadSavedOrders();
        setViewState('payment');
      } else if ('error' in response) {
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
  };

  const handlePayOrder = async () => {
    if (!currentOrder) return;
    
    setIsPaying(true);
    setError(null);
    
    try {
      const sig = await sendSol(currentOrder.payment.address, currentOrder.payment.amountSol);
      setTxSignature(sig);
      updateOrderStatus(currentOrder.orderId, 'processing', sig);
      loadSavedOrders();
      setViewState('processing');
    } catch (err) {
      setError((err as Error).message || 'Payment failed');
    } finally {
      setIsPaying(false);
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const formatTime = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const resetForm = () => {
    setViewState('form');
    setAmount('50');
    setEmail('');
    setOrderId(null);
    setCurrentOrder(null);
    setTxSignature(null);
    setError(null);
    setFormError(null);
    setTimeRemaining(0);
  };

  const costBreakdown = calculateTotalCost(parseFloat(amount) || 0);

  const getStatusIcon = (status: OrderStatus) => {
    switch (status) {
      case 'completed':
        return <CheckCircle className="w-3.5 h-3.5 text-green-400" />;
      case 'processing':
        return <Loader2 className="w-3.5 h-3.5 text-blue-400 animate-spin" />;
      case 'pending':
        return <Clock className="w-3.5 h-3.5 text-yellow-400" />;
      case 'failed':
      case 'expired':
        return <AlertCircle className="w-3.5 h-3.5 text-red-400" />;
      default:
        return <Clock className="w-3.5 h-3.5 text-muted" />;
    }
  };

  // API Key Setup View
  if (viewState === 'setup') {
    return (
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="px-6 py-8 min-h-[400px] space-y-6"
      >
        <div className="flex items-center gap-3">
          <button onClick={onBack} className="p-1 hover:bg-ink/5 rounded-lg transition-colors">
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h2 className="font-display text-xl font-medium">Connect Starpay</h2>
        </div>

        <div className="text-center py-4">
          <div className="w-16 h-16 mx-auto rounded-full border-2 border-hairline flex items-center justify-center mb-4">
            <Key className="w-8 h-8 text-muted" />
          </div>
          <p className="text-sm text-muted">
            Issue virtual Visa & Mastercard gift cards instantly. Enter your API key to get started.
          </p>
        </div>

        <div>
          <label className="block text-xs text-muted uppercase tracking-wider mb-2">API Key</label>
          <input
            type="text"
            value={apiKeyInput}
            onChange={(e) => setApiKeyInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSaveApiKey()}
            placeholder="Enter your Starpay API key"
            className="w-full px-4 py-3 border border-hairline rounded-xl bg-transparent focus:border-muted focus:outline-none font-mono text-sm"
            autoFocus
          />
        </div>

        <button
          onClick={handleSaveApiKey}
          disabled={!apiKeyInput.trim() || savingApiKey}
          className="w-full py-3.5 bg-ink text-paper rounded-xl font-medium text-sm uppercase tracking-wider disabled:opacity-50 flex items-center justify-center gap-2"
        >
          {savingApiKey ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
          Connect
        </button>

        <p className="text-xs text-muted text-center">
          Get your API key at{' '}
          <a 
            href="https://www.starpay.cards/api-dashboard" 
            target="_blank" 
            rel="noopener noreferrer"
            className="underline hover:text-ink"
          >
            starpay.cards/api-dashboard
          </a>
        </p>
      </motion.div>
    );
  }

  // Payment View
  if (viewState === 'payment' && currentOrder) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="px-6 py-8 min-h-[400px] space-y-6"
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button onClick={resetForm} className="p-1 hover:bg-ink/5 rounded-lg transition-colors">
              <ArrowLeft className="w-5 h-5" />
            </button>
            <h2 className="font-display text-xl font-medium">Send Payment</h2>
          </div>
          <div className={`text-sm font-mono ${timeRemaining < 300 ? 'text-red-400' : 'text-muted'}`}>
            {formatTime(timeRemaining)}
          </div>
        </div>

        <div className="text-center py-4">
          <p className="font-mono text-3xl font-medium">{currentOrder.payment.amountSol.toFixed(4)} SOL</p>
          <p className="text-xs text-muted mt-1">
            ${currentOrder.pricing.total.toFixed(2)} @ ${currentOrder.payment.solPrice.toFixed(2)}/SOL
          </p>
        </div>

        {/* Payment Address */}
        <div className="p-4 rounded-xl border border-hairline">
          <p className="text-xs text-muted uppercase tracking-wider mb-2">Send SOL to</p>
          <div className="flex items-center gap-2">
            <code className="flex-1 text-xs font-mono break-all bg-ink/5 p-2 rounded">
              {currentOrder.payment.address}
            </code>
            <button 
              onClick={() => copyToClipboard(currentOrder.payment.address)}
              className="p-2 text-muted hover:text-ink transition-colors"
            >
              {copied ? <CheckCircle className="w-4 h-4 text-green-400" /> : <Copy className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Balance check */}
        {currentOrder.payment.amountSol > solBalance && (
          <div className="flex items-center gap-2 text-sm text-red-400 bg-red-400/10 rounded-lg p-3">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>Insufficient balance. You need {currentOrder.payment.amountSol.toFixed(4)} SOL.</span>
          </div>
        )}

        {error && (
          <div className="flex items-center gap-2 text-sm text-red-400 bg-red-400/10 rounded-lg p-3">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div className="space-y-3">
          <button
            onClick={handlePayOrder}
            disabled={isPaying || timeRemaining <= 0 || currentOrder.payment.amountSol > solBalance}
            className="w-full py-3.5 bg-ink text-paper rounded-xl font-medium text-sm uppercase tracking-wider disabled:opacity-50 flex items-center justify-center gap-2"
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
            className="w-full py-2 text-sm text-muted hover:text-ink transition-colors"
          >
            Cancel
          </button>
        </div>
      </motion.div>
    );
  }

  // Processing View
  if (viewState === 'processing') {
    return (
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="px-6 py-8 min-h-[400px] flex items-center justify-center"
      >
        <div className="text-center">
          <Loader2 className="w-12 h-12 mx-auto animate-spin text-muted mb-4" />
          <h2 className="font-display text-xl font-medium mb-2">Processing</h2>
          <p className="text-sm text-muted">Waiting for confirmation...</p>
          {txSignature && (
            <a
              href={`https://explorer.solana.com/tx/${txSignature}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-xs text-muted hover:text-ink mt-4"
            >
              <span className="font-mono">{txSignature.slice(0, 8)}...{txSignature.slice(-8)}</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          )}
        </div>
      </motion.div>
    );
  }

  // Success View
  if (viewState === 'success') {
    return (
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="px-6 py-8 min-h-[400px] space-y-6"
      >
        <div className="text-center">
          <div className="w-20 h-20 mx-auto rounded-full border-2 border-green-500 flex items-center justify-center mb-4">
            <CheckCircle className="w-10 h-10 text-green-400" />
          </div>
          <h2 className="font-display text-xl font-medium">Card Created!</h2>
          <p className="text-sm text-muted mt-2">Card details will be sent to {email}</p>
        </div>

        <div className="p-4 rounded-xl border border-hairline space-y-3">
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
        </div>

        <div className="space-y-3">
          <button
            onClick={resetForm}
            className="w-full py-3.5 bg-ink text-paper rounded-xl font-medium text-sm uppercase tracking-wider"
          >
            Issue Another Card
          </button>
          <button
            onClick={onBack}
            className="w-full py-2 text-sm text-muted hover:text-ink transition-colors"
          >
            Back to Wallet
          </button>
        </div>
      </motion.div>
    );
  }

  // Error View
  if (viewState === 'error') {
    return (
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="px-6 py-8 min-h-[400px] space-y-6"
      >
        <div className="text-center">
          <div className="w-20 h-20 mx-auto rounded-full border-2 border-red-500/50 flex items-center justify-center mb-4">
            <AlertCircle className="w-10 h-10 text-red-400" />
          </div>
          <h2 className="font-display text-xl font-medium">Order Failed</h2>
          <p className="text-sm text-muted mt-2">{error}</p>
        </div>

        <div className="space-y-3">
          <button
            onClick={resetForm}
            className="w-full py-3.5 bg-ink text-paper rounded-xl font-medium text-sm uppercase tracking-wider"
          >
            Try Again
          </button>
          <button
            onClick={onBack}
            className="w-full py-2 text-sm text-muted hover:text-ink transition-colors"
          >
            Back to Wallet
          </button>
        </div>
      </motion.div>
    );
  }

  // Confirm View
  if (viewState === 'confirm') {
    return (
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="px-6 py-8 min-h-[400px] space-y-6"
      >
        <div className="flex items-center gap-3">
          <button onClick={() => setViewState('form')} className="p-1 hover:bg-ink/5 rounded-lg transition-colors">
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h2 className="font-display text-xl font-medium">Confirm Order</h2>
        </div>

        <div className="text-center py-4">
          <div className={`w-20 h-12 mx-auto border border-hairline rounded-lg flex items-center justify-center mb-4 ${cardType === 'visa' ? 'bg-ink/5' : 'bg-ink/10'}`}>
            <span className="text-xs font-medium uppercase tracking-wider">{cardType}</span>
          </div>
          <p className="font-mono text-3xl font-medium">${parseFloat(amount).toFixed(2)}</p>
          <p className="text-xs text-muted mt-1">Virtual Gift Card</p>
        </div>

        <div className="p-4 rounded-xl border border-hairline space-y-3">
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

        <div className="p-4 rounded-xl border border-hairline">
          <div className="flex items-center gap-3">
            <Mail className="w-4 h-4 text-muted" />
            <div>
              <p className="text-xs text-muted">Deliver to</p>
              <p className="text-sm font-mono">{email}</p>
            </div>
          </div>
        </div>

        <div className="space-y-3">
          <button
            onClick={handleCreateOrder}
            className="w-full py-3.5 bg-ink text-paper rounded-xl font-medium text-sm uppercase tracking-wider"
          >
            Create Order
          </button>
          <button
            onClick={() => setViewState('form')}
            className="w-full py-2 text-sm text-muted hover:text-ink transition-colors"
          >
            Edit Details
          </button>
        </div>
      </motion.div>
    );
  }

  // Form View (default)
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="px-6 py-8 space-y-6"
    >
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <button onClick={onBack} className="p-1 hover:bg-ink/5 rounded-lg transition-colors">
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h2 className="font-display text-xl font-medium">Virtual Card</h2>
        </div>
        <button 
          onClick={() => setShowHistory(!showHistory)}
          className="text-xs text-muted hover:text-ink transition-colors"
        >
          {showHistory ? 'New Card' : 'History'}
        </button>
      </div>

      <AnimatePresence mode="wait">
        {showHistory ? (
          // History View
          <motion.div
            key="history"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="space-y-3"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs text-muted uppercase tracking-wider">Recent Orders</span>
              <button onClick={loadSavedOrders} className="p-1 text-muted hover:text-ink">
                <RefreshCw className="w-3.5 h-3.5" />
              </button>
            </div>
            
            {savedOrders.length === 0 ? (
              <div className="text-center py-8 text-sm text-muted">No orders yet</div>
            ) : (
              savedOrders.map((order) => (
                <div key={order.orderId} className="p-3 rounded-xl border border-hairline">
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
                  <div className="text-xs text-muted font-mono">
                    {order.orderId.slice(0, 16)}...
                  </div>
                </div>
              ))
            )}
          </motion.div>
        ) : (
          // Form View
          <motion.div
            key="form"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="space-y-4"
          >
            <div className="text-center">
              <div className="w-16 h-16 mx-auto rounded-full border-2 border-hairline flex items-center justify-center mb-3">
                <CreditCard className="w-6 h-6 text-muted" />
              </div>
              <p className="text-xs text-muted">Issue instant virtual gift cards</p>
            </div>

            {/* Amount Input */}
            <div>
              <label className="block text-xs text-muted uppercase tracking-wider mb-2">Card Value (USD)</label>
              <div className="relative">
                <DollarSign className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-muted" />
                <input
                  type="number"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  min="5"
                  max="10000"
                  placeholder="50"
                  className="w-full pl-10 pr-4 py-3 border border-hairline rounded-xl bg-transparent focus:border-muted focus:outline-none font-mono text-sm"
                />
              </div>
              <p className="text-xs text-muted mt-1.5">$5 - $10,000</p>
            </div>

            {/* Card Type */}
            <div>
              <label className="block text-xs text-muted uppercase tracking-wider mb-2">Card Type</label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() => setCardType('visa')}
                  className={`py-3 text-sm font-medium uppercase tracking-wider border rounded-xl transition-colors ${
                    cardType === 'visa'
                      ? 'border-ink bg-ink text-paper'
                      : 'border-hairline hover:border-muted'
                  }`}
                >
                  Visa
                </button>
                <button
                  onClick={() => setCardType('mastercard')}
                  className={`py-3 text-sm font-medium uppercase tracking-wider border rounded-xl transition-colors ${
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
              <label className="block text-xs text-muted uppercase tracking-wider mb-2">Delivery Email</label>
              <div className="relative">
                <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-muted" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="recipient@example.com"
                  className="w-full pl-10 pr-4 py-3 border border-hairline rounded-xl bg-transparent focus:border-muted focus:outline-none text-sm"
                />
              </div>
            </div>

            {formError && (
              <div className="flex items-center gap-2 text-sm text-red-400 bg-red-400/10 rounded-lg p-3">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                <span>{formError}</span>
              </div>
            )}

            {/* Cost Preview */}
            {parseFloat(amount) >= 5 && (
              <div className="p-3 rounded-xl border border-hairline">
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

            <button
              onClick={handleProceed}
              disabled={!email || parseFloat(amount) < 5}
              className="w-full py-3.5 bg-ink text-paper rounded-xl font-medium text-sm uppercase tracking-wider disabled:opacity-50"
            >
              Continue
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
