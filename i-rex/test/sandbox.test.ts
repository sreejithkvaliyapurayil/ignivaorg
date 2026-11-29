import assert from 'node:assert/strict';
import { test } from 'node:test';
import { findOffering } from '../src/catalog';
import { quote } from '../src/domain';
import { makeSandbox } from '../src/sandbox';

function fixture() {
  const storage = new Map<string, string>();
  return makeSandbox({
    getItem: key => storage.get(key) ?? null,
    setItem: (key, value) => storage.set(key, value),
  });
}

const request = { id: 'demo-1', offeringId: 'technology', structure: 'llp', amount: 500000, acknowledged: true } as const;

test('quote calculates unit count, fee and monthly scenarios', () => {
  const offer = findOffering('technology');
  const result = quote(offer, 500000);
  assert.equal(result.units, 1);
  assert.equal(result.fee, 500);
  assert.deepEqual(result.scenarios, [6667, 8333, 10000]);
  assert.throws(() => quote(offer, 200001));
  assert.throws(() => quote(offer, Infinity));
});

test('allocation enforces mode, KYC, tier, structure, acknowledgement and idempotency', () => {
  const app = fixture();
  assert.throws(() => app.subscribe(request));
  app.setMode(true);
  assert.throws(() => app.subscribe(request));
  app.setTier('Verified');
  assert.throws(() => app.subscribe({ ...request, acknowledged: false }));
  assert.throws(() => app.subscribe({ ...request, structure: 'token' }));
  assert.throws(() => app.subscribe({ ...request, amount: 5_500_000 }));
  const receipt = app.subscribe(request);
  assert.deepEqual(app.subscribe(request), receipt);
  assert.equal(app.read().orders.length, 1);
  assert.throws(() => app.subscribe({ ...request, amount: 220000 }));
  app.setMode(false);
  assert.throws(() => app.distribute());
});

test('payout schedule is relative to allocation date and reset clears ledger', () => {
  const app = fixture();
  app.setMode(true);
  app.setTier('Institutional');
  app.subscribe({ ...request, id: 'monthly', offeringId: 'logistics', structure: 'token', amount: 100000 });
  app.distribute();
  app.subscribe(request);
  assert.throws(() => app.subscribe({ ...request, offeringId: 'hotel' }), /unavailable/);
  assert.equal(app.read().distributions.filter(row => row.orderId === request.id).length, 0);
  app.distribute();
  assert.equal(app.read().distributions.filter(row => row.orderId === request.id).length, 1);
  app.reset();
  assert.deepEqual(app.read(), { active: true, tier: 'Visitor', period: 0, orders: [], distributions: [] });
});

test('allocation rejects orders above remaining offering capacity', () => {
  const app = fixture();
  app.setMode(true);
  app.setTier('Institutional');
  assert.throws(() => app.subscribe({ ...request, amount: 50_500_000 }), /capacity/);
});
