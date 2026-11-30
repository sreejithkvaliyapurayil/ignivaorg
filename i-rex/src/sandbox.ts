import { findOffering, offerings } from './catalog';
import { emptyState, periods, placeOrder, distributionScenarios } from './domain';
import type { SandboxGateway, SandboxState } from './domain';

export function makeSandbox(storage: Pick<Storage, 'getItem' | 'setItem'>): SandboxGateway {
  const key = 'igniva-irex-sandbox-v1';
  const read = (): SandboxState => {
    const value = storage.getItem(key);
    return value ? JSON.parse(value) as SandboxState : emptyState();
  };
  const save = (state: SandboxState) => storage.setItem(key, JSON.stringify(state));
  return {
    read,
    setMode(active) { save({ ...read(), active }); },
    setTier(tier) {
      const state = read();
      if (!state.active) throw new Error('Enable demo mode to switch investor tiers.');
      save({ ...state, tier });
    },
    subscribe(request) {
      const state = read();
      if (!offerings.some(offer => offer.id === request.offeringId)) throw new Error('Offering unavailable.');
      const order = placeOrder(state, findOffering(request.offeringId), request, new Date().toISOString());
      if (!state.orders.some(item => item.id === order.id)) save({ ...state, orders: [...state.orders, order] });
      return order;
    },
    distribute() {
      const state = read();
      if (!state.active || !state.orders.length) throw new Error('A sandbox holding is required.');
      const period = state.period + 1;
      const date = new Date().toISOString();
      const distributions = state.orders.flatMap(order => {
        const offer = findOffering(order.offeringId);
        const interval = 12 / periods[offer.frequency];
        const age = period - order.startedMonth;
        if (age > offer.tenure || age % interval !== 0) return [];
        return [{ orderId: order.id, period, amount: distributionScenarios(offer, order.amount)[1], date }];
      });
      save({ ...state, period, distributions: [...state.distributions, ...distributions] });
    },
    reset() {
      if (!read().active) throw new Error('Enable demo mode to reset it.');
      save({ ...emptyState(), active: true });
    },
  };
}
