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

const request = { id: 'demo-1', offeringId: 'trade', structure: 'llp', amount: 250000, acknowledged: true } as const;

test('quote calculates unit count, fee and quarterly scenarios', () => {
  const offer = findOffering('trade');
  const result = quote(offer, 250000);
  assert.equal(result.units, 10);
  assert.equal(result.fee, 2500);
  assert.equal(result.scenarios[1], 6406);
  assert.throws(() => quote(offer, 250001));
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
  assert.throws(() => app.subscribe({ ...request, amount: 5_025_000 }));
  const receipt = app.subscribe(request);
  assert.deepEqual(app.subscribe(request), receipt);
  assert.equal(app.read().orders.length, 1);
  assert.throws(() => app.subscribe({ ...request, amount: 275000 }));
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
  app.distribute();
  app.distribute();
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
  assert.throws(() => app.subscribe({ ...request, amount: 42_025_000 }), /capacity/);
});
