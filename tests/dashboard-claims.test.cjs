const { test } = require('node:test');
const assert = require('node:assert/strict');
const { dashboardHarness, text, all, settle } = require('./support/dashboard-harness.cjs');
const contact = { id: 'contact-a', worker_id: 1, worker_name: 'Pekerja Uji', status: 'active', garansi_sampai: '2099-01-01T00:00:00Z' };
const props = onSubmit => ({ contacts: [contact], claims: [], busy: false, onSubmit });
const form = tree => all(tree, n => n.type === 'form')[0];
const button = (tree, label) => all(tree, n => n.type === 'button' && text(n) === label)[0];
const pendingProps = { busyId: null, onResolve: async () => true };
const report = n => ({ id: 'report-' + n, unlocked_id: 'contact-' + n, status: 'pending', alasan: 'nomor_salah', worker_nama: 'Pekerja ' + n, created_at: '2026-01-01T00:00:00.123456Z' });

// Removing the awaited result handling would discard this draft before the server responds.
test('draft remains open while claim submission is pending', async () => {
  let finish; const done = new Promise(resolve => { finish = resolve; });
  const h = await dashboardHarness({ 'BuyerClaims.formFor': contact.id, 'BuyerClaims.evidence': 'Bukti belum terkirim' });
  const p = props(() => done);
  form(h.render('BuyerClaims', p)).props.onSubmit({ preventDefault() {} });
  await settle();
  const tree = h.render('BuyerClaims', p);
  assert.ok(form(tree)); assert.equal(h.state.get('BuyerClaims.evidence'), 'Bukti belum terkirim');
  assert.equal(form(tree).props['aria-busy'], true);
  finish({ ok: true }); await settle();
});
test('failed claim preserves the entered evidence and enables retry', async () => {
  const h = await dashboardHarness({ 'BuyerClaims.formFor': contact.id, 'BuyerClaims.evidence': 'Bukti koneksi gagal' });
  const p = props(async () => ({ ok: false, message: 'Pengiriman gagal' }));
  form(h.render('BuyerClaims', p)).props.onSubmit({ preventDefault() {} }); await settle();
  const tree = h.render('BuyerClaims', p);
  assert.equal(h.state.get('BuyerClaims.evidence'), 'Bukti koneksi gagal');
  assert.match(text(tree), /Pengiriman gagal/); assert.equal(button(tree, 'Kirim klaim').props.disabled, false);
});
test('rejected claim Promise preserves draft and releases busy state', async () => {
  const h = await dashboardHarness({ 'BuyerClaims.formFor': contact.id, 'BuyerClaims.evidence': 'Bukti request putus' });
  const p = props(async () => { throw new Error('network'); });
  form(h.render('BuyerClaims', p)).props.onSubmit({ preventDefault() {} }); await settle();
  const tree = h.render('BuyerClaims', p);
  assert.ok(form(tree)); assert.equal(h.state.get('BuyerClaims.evidence'), 'Bukti request putus');
  assert.ok(all(tree, n => n.props.role === 'alert').length); assert.equal(button(tree, 'Kirim klaim').props.disabled, false);
});
test('successful claim alone closes the form and clears evidence', async () => {
  const h = await dashboardHarness({ 'BuyerClaims.formFor': contact.id, 'BuyerClaims.evidence': 'Bukti terkirim' });
  const p = props(async () => ({ ok: true }));
  form(h.render('BuyerClaims', p)).props.onSubmit({ preventDefault() {} }); await settle();
  const tree = h.render('BuyerClaims', p);
  assert.equal(form(tree), undefined); assert.equal(h.state.get('BuyerClaims.evidence'), '');
  assert.match(text(tree), /Klaim terkirim/);
});
test('duplicate submit events cannot send the same claim twice', async () => {
  let sends = 0, finish; const pending = new Promise(resolve => { finish = resolve; });
  const h = await dashboardHarness({ 'BuyerClaims.formFor': contact.id });
  const p = props(() => { sends++; return pending; });
  const submit = form(h.render('BuyerClaims', p)).props.onSubmit;
  submit({ preventDefault() {} }); submit({ preventDefault() {} });
  assert.equal(sends, 1); finish({ ok: false }); await settle();
});
// Next-page cursors must use the last visible row, not the lookahead record (which would skip one).
test('admin next page uses the last visible claim cursor without dropping lookahead', async () => {
  const calls = [];
  const h = await dashboardHarness({}, { rpc: async (name, args) => { calls.push({ name, args }); return { data: Array.from({ length: 26 }, (_, i) => report(i + 1)), error: null }; } });
  h.render('AdminClaimsPanel', pendingProps); h.effects[0](); await settle();
  const tree = h.render('AdminClaimsPanel', pendingProps);
  assert.match(text(tree), /Pekerja 25/); assert.doesNotMatch(text(tree), /Pekerja 26/);
  button(tree, 'Berikutnya').props.onClick();
  h.render('AdminClaimsPanel', pendingProps); h.effects[0](); await settle();
  assert.equal(calls[1].args.p_after_id, 'report-25');
  assert.equal(calls[1].args.p_after_created_at, '2026-01-01T00:00:00.123456Z');
  assert.equal(calls[1].args.p_view, 'pending');
});
test('admin history switches query mode and resets its pagination cursor', async () => {
  const calls = [];
  const h = await dashboardHarness({}, { rpc: async (name, args) => { calls.push(args); return { data: [], error: null }; } });
  let tree = h.render('AdminClaimsPanel', pendingProps); h.effects[0](); await settle();
  tree = h.render('AdminClaimsPanel', pendingProps); button(tree, 'Riwayat keputusan').props.onClick();
  h.render('AdminClaimsPanel', pendingProps); h.effects[0](); await settle();
  assert.equal(calls.at(-1).p_view, 'history'); assert.equal(calls.at(-1).p_after_id, null);
  assert.match(text(h.render('AdminClaimsPanel', pendingProps)), /Belum ada riwayat keputusan/);
});
test('admin page load errors show retry rather than an empty-queue assertion', async () => {
  const h = await dashboardHarness({}, { rpc: async () => ({ data: null, error: { code: 'PGRST202' } }) });
  h.render('AdminClaimsPanel', pendingProps); h.effects[0](); await settle();
  const tree = h.render('AdminClaimsPanel', pendingProps);
  assert.ok(button(tree, 'Coba muat klaim')); assert.doesNotMatch(text(tree), /Tidak ada klaim yang menunggu/);
});
test('previous page restores its earlier cursor', async () => {
  const calls = [];
  const h = await dashboardHarness({}, { rpc: async (name, args) => { calls.push(args); return { data: Array.from({ length: 26 }, (_, i) => report(i + 1)), error: null }; } });
  h.render('AdminClaimsPanel', pendingProps); h.effects[0](); await settle();
  button(h.render('AdminClaimsPanel', pendingProps), 'Berikutnya').props.onClick();
  h.render('AdminClaimsPanel', pendingProps); h.effects[0](); await settle();
  button(h.render('AdminClaimsPanel', pendingProps), 'Sebelumnya').props.onClick();
  h.render('AdminClaimsPanel', pendingProps); h.effects[0](); await settle();
  assert.equal(calls.at(-1).p_after_id, null); assert.equal(calls.at(-1).p_after_created_at, null);
});

const buyer = { id: 'test-buyer', email: 'pembeli@example.invalid', app_metadata: {} };
function failedRead() {
  const query = { then(ok, no) { return Promise.resolve({ data: null, error: { message: 'read failed' } }).then(ok, no); } };
  for (const method of ['select', 'eq', 'order', 'limit']) query[method] = () => query;
  return query;
}
test('buyer account reports an RPC rejection inside the still-open claim form', async () => {
  const h = await dashboardHarness({ 'BuyerAccount.active': 'claims', 'BuyerAccount.contacts': [contact], 'BuyerClaims.formFor': contact.id, 'BuyerClaims.evidence': 'Bukti disimpan' }, { rpc: async () => ({ data: null, error: { message: 'denied' } }) });
  const p = { user: buyer, role: 'buyer' };
  form(h.render('BuyerAccount', p)).props.onSubmit({ preventDefault() {} }); await settle();
  const tree = h.render('BuyerAccount', p);
  assert.ok(form(tree)); assert.equal(h.state.get('BuyerClaims.evidence'), 'Bukti disimpan');
  assert.ok(all(form(tree), n => n.props.role === 'alert').length); assert.equal(h.state.get('BuyerAccount.claimBusy'), false);
});
test('saved claim remains successful when refreshing account history fails', async () => {
  const h = await dashboardHarness({ 'BuyerAccount.active': 'claims', 'BuyerAccount.contacts': [contact], 'BuyerClaims.formFor': contact.id, 'BuyerClaims.evidence': 'Bukti terkirim' }, { rpc: async name => name === 'submit_buyer_report' ? { data: { id: 'saved-claim' }, error: null } : { data: null, error: { message: 'read failed' } }, from: failedRead });
  const p = { user: buyer, role: 'buyer' };
  form(h.render('BuyerAccount', p)).props.onSubmit({ preventDefault() {} }); await settle();
  const tree = h.render('BuyerAccount', p);
  assert.equal(form(tree), undefined); assert.equal(h.state.get('BuyerAccount.contacts')[0].status, 'reported');
  assert.match(text(tree), /Klaim sudah terkirim/); assert.equal(h.state.get('BuyerAccount.claimBusy'), false);
});
test('admin result message follows the returned decision rather than the clicked action', async () => {
  const claim = report(1);
  const h = await dashboardHarness({ 'AdminAccount.summary': { paid_revenue: 0, paid_orders: 0, pending_orders: 0, pending_reports: 1, active_workers: 0, contact_opens_30d: 0 }, 'AdminAccount.reports': [claim] }, { rpc: async name => name === 'resolve_buyer_report' ? { data: { ...claim, status: 'rejected', kredit_dikembalikan: false }, error: null } : { data: [], error: null } });
  const p = { user: { ...buyer, app_metadata: { role: 'admin' } }, role: 'admin' };
  button(h.render('AdminAccount', p), 'Setujui + kredit').props.onClick(); await settle();
  const tree = h.render('AdminAccount', p);
  assert.match(text(tree), /berstatus ditolak/); assert.doesNotMatch(text(tree), /Klaim disetujui/);
  assert.equal(h.state.get('AdminAccount.busyId'), null);
});

test('a cancelled page response cannot overwrite the new history page', async () => {
  let finish; const slow = new Promise(resolve => { finish = resolve; }); let call = 0;
  const h = await dashboardHarness({}, { rpc: () => ++call === 1 ? slow : Promise.resolve({ data: [], error: null }) });
  let tree = h.render('AdminClaimsPanel', pendingProps); const cleanup = h.effects[0]();
  button(tree, 'Riwayat keputusan').props.onClick(); cleanup();
  h.render('AdminClaimsPanel', pendingProps); h.effects[0](); await settle();
  finish({ data: [report(99)], error: null }); await settle();
  tree = h.render('AdminClaimsPanel', pendingProps);
  assert.doesNotMatch(text(tree), /Pekerja 99/); assert.match(text(tree), /Belum ada riwayat keputusan/);
});
test('buyer claim draft stays mounted and survives tab navigation during a failed request', async () => {
  let finish; const pending = new Promise(resolve => { finish = resolve; });
  const h = await dashboardHarness({ 'BuyerAccount.active': 'claims', 'BuyerAccount.contacts': [{ ...contact, no_wa_terbuka: '08000000001' }], 'BuyerClaims.formFor': contact.id, 'BuyerClaims.evidence': 'Bukti saat pindah tab' }, { rpc: name => name === 'submit_buyer_report' ? pending : Promise.resolve({ data: [], error: null }) });
  const p = { user: buyer, role: 'buyer' };
  form(h.render('BuyerAccount', p)).props.onSubmit({ preventDefault() {} }); await settle();
  h.state.set('BuyerAccount.active', 'overview');
  let tree = h.render('BuyerAccount', p);
  const hiddenClaims = all(tree, n => n.type === 'div' && n.props.hidden === true)[0];
  assert.ok(hiddenClaims, 'claims pane should stay mounted while another tab is active');
  assert.equal(form(hiddenClaims).props['aria-busy'], true);
  finish({ data: null, error: { message: 'request rejected' } }); await settle();
  h.state.set('BuyerAccount.active', 'claims');
  tree = h.render('BuyerAccount', p);
  assert.equal(h.state.get('BuyerClaims.evidence'), 'Bukti saat pindah tab');
  assert.match(text(tree), /Klaim belum dapat dikirim/);
});

test('admin parent refresh preserves the selected history view', async () => {
  let finishRegistrations;
  const h = await dashboardHarness({ 'AdminAccount.active': 'claims' }, { rpc: async name => {
    if (name === 'admin_dashboard_summary') return { data: [{ paid_revenue: 0, paid_orders: 0, pending_orders: 0, pending_reports: 0, active_workers: 0, contact_opens_30d: 0 }], error: null };
    if (name === 'admin_list_pending_registrations') return new Promise(resolve => { finishRegistrations = resolve; });
    return { data: [], error: null };
  } });
  const p = { user: { ...buyer, app_metadata: { role: 'admin' } }, role: 'admin' };
  h.render('AdminAccount', p); h.effects.slice().forEach(effect => effect()); await settle(); await settle();
  assert.ok(finishRegistrations, 'initial parent refresh should still be pending');
  let tree = h.render('AdminAccount', p);
  button(tree, 'Riwayat keputusan').props.onClick();
  tree = h.render('AdminAccount', p);
  assert.equal(button(tree, 'Riwayat keputusan').props['aria-pressed'], true);
  finishRegistrations({ data: [], error: null }); await settle(); await settle();
  tree = h.render('AdminAccount', p);
  assert.equal(button(tree, 'Riwayat keputusan').props['aria-pressed'], true);
});

