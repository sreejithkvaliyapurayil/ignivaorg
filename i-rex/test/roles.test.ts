import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { isIrexAdmin } from '../src/roles';

test('only the two verified Google users have admin rights', () => {
  const rules = readFileSync(new URL('../firestore.rules', import.meta.url), 'utf8');
  const ruleEmails = [...rules.matchAll(/'([^']+@gmail\.com)'/g)].map(match => match[1]);
  assert.deepEqual(ruleEmails, ['ignivatechisland@gmail.com', 'sreejithkvaliyapurayil@gmail.com']);
  for (const email of ruleEmails) {
    assert.equal(isIrexAdmin('google.com', true, email), true);
    assert.equal(isIrexAdmin('google.com', false, email), false);
    assert.equal(isIrexAdmin('password', true, email), false);
  }
  assert.equal(isIrexAdmin('google.com', true, 'investor@gmail.com'), false);
  assert.equal(isIrexAdmin('google.com', true, undefined), false);
});
