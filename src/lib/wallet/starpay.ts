// ============================================================================
// Starpay API Integration for Web Wallet
// ============================================================================

export type CardType = 'visa' | 'mastercard';
export type OrderStatus = 'pending' | 'processing' | 'completed' | 'failed' | 'expired';

export interface CreateOrderRequest {
  amount: number;
  cardType: CardType;
  email: string;
}

export interface CreateOrderResponse {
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
    resellerMarkup: number;
    total: number;
  };
  feeTier: 'Standard' | 'Silver' | 'Gold' | 'Diamond';
  expiresAt: string;
  checkStatusUrl: string;
}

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
    txSignature?: string;
  };
}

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
}

const API_BASE_URL = '/api/starpay';

async function fetchStarpayProxy<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${path}`, init);
  return response.json();
}

/**
 * Create a card order via the Specter backend proxy
 */
export async function createCardOrder(
  request: CreateOrderRequest,
  _apiKey?: string
): Promise<CreateOrderResponse | StarpayError> {
  return fetchStarpayProxy('/order', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(request),
  });
}

/**
 * Get order status via the Specter backend proxy
 */
export async function getOrderStatus(
  orderId: string,
  _apiKey?: string
): Promise<OrderStatusResponse | StarpayError> {
  return fetchStarpayProxy(`/order?orderId=${encodeURIComponent(orderId)}`);
}

/**
 * Get pricing for an amount via the Specter backend proxy
 */
export async function getPricing(
  amount: number,
  _apiKey?: string
): Promise<PricingResponse | StarpayError> {
  return fetchStarpayProxy(`/pricing?amount=${encodeURIComponent(amount)}`);
}

// ============================================================================
// Utility Functions
// ============================================================================

export function validateCardAmount(amount: number): { valid: boolean; error?: string } {
  if (amount < 5) {
    return { valid: false, error: 'Minimum card value is $5' };
  }
  if (amount > 10000) {
    return { valid: false, error: 'Maximum card value is $10,000' };
  }
  return { valid: true };
}

export function validateEmail(email: string): boolean {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}

export function getFeeTier(amount: number): { tier: string; percent: number } {
  if (amount >= 10000) return { tier: 'Diamond', percent: 1.0 };
  if (amount >= 5000) return { tier: 'Gold', percent: 1.5 };
  if (amount >= 1000) return { tier: 'Silver', percent: 2.0 };
  return { tier: 'Standard', percent: 2.5 };
}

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

export function getTimeRemaining(expiresAt: string): number {
  const remaining = new Date(expiresAt).getTime() - Date.now();
  return Math.max(0, Math.floor(remaining / 1000));
}

export function isOrderExpired(expiresAt: string): boolean {
  return new Date(expiresAt) < new Date();
}
