export const structureNames = {
  llp: 'LLP Share / Contribution',
  token: 'Tokenised Real Estate',
} as const;

export type Structure = keyof typeof structureNames;
export type Frequency = 'Monthly' | 'Quarterly' | 'Annual';
export interface Offering {
  id: string;
  name: string;
  category: string;
  location: string;
  image: string;
  structure: Structure;
  valuation: number;
  raise: number;
  funded: number;
  unitPrice: number;
  minimum: number;
  yieldBps: number;
  yieldRange?: readonly [number, number];
  frequency: Frequency;
  tenure: number;
  lockIn: number;
  description: string;
}

export type Tier = 'Visitor' | 'Verified' | 'Institutional';
export const limits: Record<Tier, number> = { Visitor: 0, Verified: 5_000_000, Institutional: 50_000_000 };
export const periods: Record<Frequency, number> = { Monthly: 12, Quarterly: 4, Annual: 1 };
export const termsVersion = 'sandbox-1';
export const notice = 'Simulated figures and documents. No offer, funds, legal interests or financial advice. Real-world fractional and LLP structures and digital token or ledger representations depend on applicable jurisdiction, eligibility, KYC/AML verification and the governing offering memorandum and agreements. Distributions are uncertain and capital may be lost.';

export interface Order {
  id: string;
  offeringId: string;
  amount: number;
  units: number;
  fee: number;
  date: string;
  startedMonth: number;
  terms: typeof termsVersion;
}

export interface Distribution {
  orderId: string;
  period: number;
  amount: number;
  date: string;
}

export interface SandboxState {
  active: boolean;
  tier: Tier;
  orders: Order[];
  distributions: Distribution[];
  period: number;
}

export interface OrderRequest {
  id: string;
  offeringId: string;
  structure: Structure;
  amount: number;
  acknowledged: boolean;
}

export interface SandboxGateway {
  read(): SandboxState;
  setMode(active: boolean): void;
  setTier(tier: Tier): void;
  subscribe(request: OrderRequest): Order;
  distribute(): void;
  reset(): void;
}

export const emptyState = (): SandboxState => ({
  active: false, tier: 'Visitor', orders: [], distributions: [], period: 0,
});

export function distributionScenarios(offer: Offering, amount: number) {
  const [low, high] = offer.yieldRange ?? [Math.max(0, offer.yieldBps - 300), offer.yieldBps + 200];
  return [low, offer.yieldBps, high].map(rate => Math.round(amount * rate / 10_000 / periods[offer.frequency]));
}

export function quote(offer: Offering, amount: number) {
  if (!Number.isSafeInteger(amount) || amount < offer.minimum || amount > offer.raise
    || amount % offer.unitPrice !== 0) {
    throw new Error('Enter a whole-unit amount within this offering’s allocation range.');
  }
  return {
    units: amount / offer.unitPrice,
    ownership: amount / offer.valuation * 100,
    fee: Math.round(amount / 1000),
    scenarios: distributionScenarios(offer, amount),
  };
}

export function remaining(offer: Offering, state: SandboxState) {
  return offer.raise - offer.funded - state.orders.filter(order => order.offeringId === offer.id)
    .reduce((total, order) => total + order.amount, 0);
}

export function placeOrder(state: SandboxState, offer: Offering, request: OrderRequest, date: string) {
  if (!state.active || !limits[state.tier]) throw new Error('Enable demo mode and select a verified demo investor tier.');
  if (!request.acknowledged || request.offeringId !== offer.id || request.structure !== offer.structure) {
    throw new Error('Confirm the offering structure and acknowledge the simulation terms.');
  }
  const existing = state.orders.find(order => order.id === request.id);
  if (existing) {
    if (existing.offeringId !== offer.id || existing.amount !== request.amount) throw new Error('Receipt already used.');
    return existing;
  }
  const estimate = quote(offer, request.amount);
  const invested = state.orders.reduce((total, order) => total + order.amount, 0);
  if (request.amount > remaining(offer, state) || invested + request.amount > limits[state.tier]) {
    throw new Error('The allocation exceeds remaining tranche capacity or your tier limit.');
  }
  return { id: request.id, offeringId: offer.id, amount: request.amount, units: estimate.units,
    fee: estimate.fee, date, startedMonth: state.period, terms: termsVersion } satisfies Order;
}
