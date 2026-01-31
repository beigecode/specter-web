// ============================================================================
// Starpay API Integration
// Virtual Visa/Mastercard card issuance service
// https://www.starpay.cards/api-dashboard/docs
// ============================================================================

export interface StarpayConfig {
  apiKey: string;
  baseUrl: string;
}

export type CardType = 'visa' | 'mastercard';

// Updated status to include 'expired' from new API
export type OrderStatus = 'pending' | 'processing' | 'completed' | 'failed' | 'expired';

// Legacy alias for compatibility
export type CardStatus = OrderStatus;

export interface CreateOrderRequest {
  amount: number; // USD value (5-10000)
  cardType: CardType;
  email: string;
}

// Legacy alias for compatibility
export type CreateCardRequest = CreateOrderRequest;

// New order response from POST /api/v1/cards/order
export interface CreateOrderResponse {
  orderId: string;
  status: OrderStatus;
  payment: {
    address: string; // Solana address to send payment to
    amountSol: number; // Exact SOL amount to pay
    solPrice: number; // Current SOL price in USD
  };
  pricing: {
    cardValue: number;
    starpayFeePercent: number;
    starpayFee: number;
    resellerMarkup: number;
    total: number;
  };
  feeTier: 'Standard' | 'Silver' | 'Gold' | 'Diamond';
  expiresAt: string; // ISO date string
  checkStatusUrl: string;
}

// Order status response from GET /api/v1/cards/order/status
export interface OrderStatusResponse {
  orderId: string;
  status: OrderStatus;
  cardType: CardType;
  amount: number;
  email: string;
  createdAt: string;
  payment?: {
    address: string;
    amountSol: number;
    txSignature?: string; // Present if payment received
  };
  card?: {
    // Present when status is 'completed'
    number?: string;
    expiry?: string;
    cvv?: string;
  };
}

// Pricing response from GET /api/v1/cards/price
export interface PricingResponse {
  cardValue: number;
  starpayFeePercent: number;
  starpayFee: number;
  resellerMarkup: number;
  total: number;
  amountSol: number;
  solPrice: number;
  feeTier: 'Standard' | 'Silver' | 'Gold' | 'Diamond';
}

export interface StarpayError {
  success: false;
  error: string;
  message: string;
  code?: string;
}

// Legacy response type for compatibility
export interface CreateCardResponse {
  success: boolean;
  cardId: string;
  totalCharged: number;
  status: OrderStatus;
  message: string;
}

// Legacy status response for compatibility
export interface CardStatusResponse {
  cardId: string;
  status: OrderStatus;
  cardType: CardType;
  amount: number;
  email: string;
  createdAt: string;
}

export interface AccountInfoResponse {
  walletAddress: string;
  projectName: string;
  balance: number;
  markup: number;
  totalCardsIssued: number;
  totalVolume: number;
  status: 'active' | 'inactive';
}

const DEFAULT_BASE_URL = 'https://www.starpay.cards/api/v1';

/**
 * Create a card order via Starpay API
 * Returns a payment address where user should send SOL
 */
export async function createCardOrder(
  request: CreateOrderRequest,
  config: StarpayConfig
): Promise<CreateOrderResponse | StarpayError> {
  const response = await fetch(`${config.baseUrl || DEFAULT_BASE_URL}/cards/order`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${config.apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      amount: request.amount,
      cardType: request.cardType,
      email: request.email,
    }),
  });

  return response.json();
}

/**
 * Get order status by ID
 * Poll every 10-30 seconds after payment is sent
 */
export async function getOrderStatus(
  orderId: string,
  config: StarpayConfig
): Promise<OrderStatusResponse | StarpayError> {
  const response = await fetch(
    `${config.baseUrl || DEFAULT_BASE_URL}/cards/order/status?orderId=${encodeURIComponent(orderId)}`,
    {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${config.apiKey}`,
      },
    }
  );

  return response.json();
}

/**
 * Get pricing for a card amount without creating an order
 */
export async function getPricing(
  amount: number,
  config: StarpayConfig
): Promise<PricingResponse | StarpayError> {
  const response = await fetch(
    `${config.baseUrl || DEFAULT_BASE_URL}/cards/price?amount=${encodeURIComponent(amount)}`,
    {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${config.apiKey}`,
      },
    }
  );

  return response.json();
}

/**
 * Get Starpay account info (balance, stats, etc.)
 */
export async function getAccountInfo(
  config: StarpayConfig
): Promise<AccountInfoResponse | StarpayError> {
  const response = await fetch(`${config.baseUrl || DEFAULT_BASE_URL}/me`, {
    method: 'GET',
    headers: {
      'Authorization': `Bearer ${config.apiKey}`,
    },
  });

  return response.json();
}

// ============================================================================
// Legacy API functions (for backwards compatibility)
// These now call the new order-based API
// ============================================================================

/**
 * @deprecated Use createCardOrder instead
 */
export async function createCard(
  request: CreateCardRequest,
  config: StarpayConfig
): Promise<CreateCardResponse | StarpayError> {
  // Call new order API but transform response to legacy format
  const result = await createCardOrder(request, config);
  
  if ('error' in result) {
    return result;
  }
  
  // Transform to legacy format
  return {
    success: true,
    cardId: result.orderId, // Map orderId to cardId for compatibility
    totalCharged: result.pricing.total,
    status: result.status,
    message: `Order created. Send ${result.payment.amountSol} SOL to ${result.payment.address}`,
  };
}

/**
 * @deprecated Use getOrderStatus instead
 */
export async function getCardStatus(
  cardId: string,
  config: StarpayConfig
): Promise<CardStatusResponse | StarpayError> {
  // Call new order status API
  const result = await getOrderStatus(cardId, config);
  
  if ('error' in result) {
    return result;
  }
  
  // Transform to legacy format
  return {
    cardId: result.orderId,
    status: result.status,
    cardType: result.cardType,
    amount: result.amount,
    email: result.email,
    createdAt: result.createdAt,
  };
}

// ============================================================================
// Validation & Utility Functions
// ============================================================================

/**
 * Validate card amount is within allowed range
 */
export function validateCardAmount(amount: number): { valid: boolean; error?: string } {
  if (amount < 5) {
    return { valid: false, error: 'Minimum card value is $5' };
  }
  if (amount > 10000) {
    return { valid: false, error: 'Maximum card value is $10,000' };
  }
  return { valid: true };
}

/**
 * Validate email format
 */
export function validateEmail(email: string): boolean {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}

/**
 * Get fee tier based on amount
 */
export function getFeeTier(amount: number): { tier: string; percent: number } {
  if (amount >= 10000) {
    return { tier: 'Diamond', percent: 1.0 };
  }
  if (amount >= 5000) {
    return { tier: 'Gold', percent: 1.5 };
  }
  if (amount >= 1000) {
    return { tier: 'Silver', percent: 2.0 };
  }
  return { tier: 'Standard', percent: 2.5 };
}

/**
 * Calculate total cost with Starpay fee (tiered pricing)
 */
export function calculateTotalCost(amount: number): { 
  cardValue: number;
  starpayFee: number;
  starpayFeePercent: number;
  feeTier: string;
  total: number;
} {
  const { tier, percent } = getFeeTier(amount);
  const starpayFee = amount * (percent / 100);
  
  return {
    cardValue: amount,
    starpayFee: Math.round(starpayFee * 100) / 100,
    starpayFeePercent: percent,
    feeTier: tier,
    total: Math.round((amount + starpayFee) * 100) / 100,
  };
}

/**
 * Check if an order has expired
 */
export function isOrderExpired(expiresAt: string): boolean {
  return new Date(expiresAt) < new Date();
}

/**
 * Get time remaining until order expires (in seconds)
 */
export function getTimeRemaining(expiresAt: string): number {
  const remaining = new Date(expiresAt).getTime() - Date.now();
  return Math.max(0, Math.floor(remaining / 1000));
}
