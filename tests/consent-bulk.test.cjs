const { test } = require('node:test');
const assert = require('node:assert/strict');
const { loadConsentBulk } = require('./support/consent-bulk-harness.cjs');

test('bulk consent cleanup removes only when every failure is definitive', async () => {
  const { shouldRemoveUnattachedBulkConsent } = await loadConsentBulk();
  assert.equal(shouldRemoveUnattachedBulkConsent(['definitive-failure', 'definitive-failure']), true);
  assert.equal(shouldRemoveUnattachedBulkConsent(['definitive-failure', 'uncertain-failure']), false);
  assert.equal(shouldRemoveUnattachedBulkConsent(['saved', 'definitive-failure']), false);
  assert.equal(shouldRemoveUnattachedBulkConsent([]), false);
});

test('only known consent RPC errors are definitive', async () => {
  const { isDefinitiveConsentPublishError } = await loadConsentBulk();
  assert.equal(isDefinitiveConsentPublishError({ code: '22023' }), true);
  assert.equal(isDefinitiveConsentPublishError({ code: 'P0002' }), true);
  assert.equal(isDefinitiveConsentPublishError({ code: '42501' }), true);
  assert.equal(isDefinitiveConsentPublishError({ code: 'PGRST202' }), false);
  assert.equal(isDefinitiveConsentPublishError(null), false);
});

test('a reported storage removal error is not treated as successful cleanup', async () => {
  const { isConsentCleanupConfirmed } = await loadConsentBulk();
  assert.equal(isConsentCleanupConfirmed(null), true);
  assert.equal(isConsentCleanupConfirmed(undefined), true);
  assert.equal(isConsentCleanupConfirmed({ message: 'storage denied' }), false);
});
