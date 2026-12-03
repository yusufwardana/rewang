// Browser regressions against the real React page and wizard, with controlled API responses.
// Start npm run dev, install agent-browser, then run:
// node --test tests/browser/worker-registration.test.cjs
const { before, after, test } = require('node:test');
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const baseUrl = 'http://127.0.0.1:5173';
let session;
function cli(args) {
  // Only fixed flags, local URLs, generated session names, and base64 JavaScript reach the shell.
  for (const arg of args) if (!/^[A-Za-z0-9_:/?.=+{}-]+$/.test(arg)) throw new Error('Unsafe CLI argument');
  if (process.platform === 'win32') return execFileSync(process.env.ComSpec || 'cmd.exe', ['/d', '/s', '/c', 'agent-browser ' + args.join(' ')], { encoding: 'utf8', timeout: 30000 });
  return execFileSync('agent-browser', args, { encoding: 'utf8', timeout: 30000 });
}
function run(...args) {
  let output;
  try { output = cli(['--session', session, '--json', ...args]); }
  catch (error) { if (typeof error.stdout !== 'string') throw error; output = error.stdout; }
  const result = JSON.parse(output);
  if (!result.success) throw new Error(result.error || 'Browser command failed');
  return result.data;
}
const evaluate = source => run('eval', '-b', Buffer.from(source).toString('base64')).result;
const flush = () => evaluate('(async()=>{for(let n=0;n<30;n++)await new Promise(requestAnimationFrame);return true})()');
const state = () => evaluate('({form:!!document.querySelector("#registration-test .intake-form"),alert:!!document.querySelector("#registration-test [role=alert]"),rolePicker:!!document.querySelector("#registration-test input[type=radio]"),path:location.pathname})');
async function mount(config) {
  const resources = performance.getEntriesByType('resource').map(entry => entry.name);
  const moduleUrl = suffix => resources.find(url => new URL(url).pathname.endsWith(suffix));
  const [reactModule, domModule, clientModule, pageModule] = await Promise.all([
    import(moduleUrl('/react.js')), import(moduleUrl('/react-dom_client.js')),
    import('/lib/supabase.ts'), import('/WorkerRegistration.tsx'),
  ]);
  const user = { id: '00000000-0000-0000-0000-000000000001', email: 'registration-test@example.invalid',
    aud: 'authenticated', role: 'authenticated', app_metadata: {}, user_metadata: {},
    created_at: '2026-01-01T00:00:00Z', email_confirmed_at: '2026-01-01T00:00:00Z' };
  let onAuth;
  const lookups = [];
  const client = clientModule.supabase;
  // Stub only the remote API boundaries; React, role loading, page effects, and wizard are real.
  client.auth.onAuthStateChange = callback => {
    onAuth = callback;
    queueMicrotask(() => callback('INITIAL_SESSION', { user }));
    return { data: { subscription: { unsubscribe() {} } } };
  };
  client.rpc = name => {
    if (name === 'get_my_role') return Promise.resolve(config.roleError
      ? { data: null, error: { code: '503', message: 'Role unavailable' } }
      : { data: config.role || 'worker', error: null });
    if (name === 'link_worker_account') return new Promise((resolve, reject) => lookups.push({ resolve, reject }));
    return Promise.resolve({ data: null, error: { code: 'TEST', message: 'Unexpected RPC: ' + name } });
  };
  client.from = () => {
    const query = new Proxy({}, { get: (_, key) => key === 'then'
      ? (resolve, reject) => Promise.resolve({ data: [], error: null }).then(resolve, reject)
      : () => query });
    return query;
  };
  sessionStorage.removeItem('rewang-role-choice');
  document.getElementById('root').style.display = 'none';
  const host = document.createElement('div'); host.id = 'registration-test'; document.body.append(host);
  const root = domModule.default.createRoot(host);
  window.__registrationTest = {
    config,
    finish: (data, error = null, index = lookups.length - 1) => {
      if (!lookups[index]) throw new Error('Registration lookup was never started');
      lookups[index].resolve({ data, error });
    },
    reject: () => lookups.at(-1).reject(new Error('Network unavailable')),
    switchUser: () => onAuth('SIGNED_IN', { user: { ...user, id: '00000000-0000-0000-0000-000000000002' } }),
  };
  root.render(reactModule.default.createElement(pageModule.default));
  for (let n = 0; n < 30; n++) await new Promise(requestAnimationFrame);
  return true;
}
function prepare(config = {}) {
  try { run('open', baseUrl + '/masuk');
    run('wait', 800); }
  catch (error) {
    // Chromium can abort its first navigation while leaving a fresh session on about:blank.
    if (!error.message.includes('ERR_ABORTED') || run('get', 'url').url !== 'about:blank') throw error;
    run('open', baseUrl + '/masuk');
  }
  evaluate('(' + mount.toString() + ')(' + JSON.stringify(config) + ')');
}
function retry() {
  evaluate('document.querySelector("#registration-test button.intake-primary").click();true');
  flush();
}
before(() => {
  session = cli(['session', 'id', '--scope', 'worktree', '--prefix', 'registration-' + process.pid]).trim();
  run('open');
  // Stop at the redirect destination rather than opening a real worker account.
  run('network', 'route', baseUrl + '/pekerja', '--body', '{}');
});
after(() => { if (session) run('close'); });

// Removing the eligibility check would expose the wizard before the lookup completes.
test('registration form stays hidden while the account lookup is pending', () => {
  prepare();
  assert.equal(state().form, false);
});
// An account with an existing profile, including an unpublished pending profile, must leave this route.
test('an existing worker profile redirects to the worker dashboard without exposing the form', () => {
  prepare();
  evaluate('window.__registrationTest.finish(37);true');
  run('wait', '--url', baseUrl + '/pekerja');
  assert.equal(run('get', 'url').url, baseUrl + '/pekerja');
});
test('only a successful lookup with no profile opens the original registration wizard', () => {
  prepare();
  evaluate('window.__registrationTest.finish(null);true');
  flush();
  assert.equal(state().form, true);
});
test('RPC errors keep the form closed and retry can confirm a new account', () => {
  prepare();
  evaluate('window.__registrationTest.finish(null,{code:"PGRST202",message:"Lookup unavailable"});true');
  flush();
  assert.deepEqual({ form: state().form, alert: state().alert }, { form: false, alert: true });
  retry();
  assert.equal(state().form, false);
  evaluate('window.__registrationTest.finish(null);true');
  flush();
  assert.equal(state().form, true);
});
test('a rejected lookup Promise displays recovery and never opens the form', () => {
  prepare();
  evaluate('window.__registrationTest.reject();true');
  flush();
  assert.deepEqual({ form: state().form, alert: state().alert }, { form: false, alert: true });
});
test('an account switch discards the previous account lookup result', () => {
  prepare();
  evaluate('window.__registrationTest.switchUser();true');
  flush();
  evaluate('window.__registrationTest.finish(37,null,0);true');
  flush();
  assert.deepEqual({ path: state().path, form: state().form }, { path: '/masuk', form: false });
  evaluate('window.__registrationTest.finish(null);true');
  flush();
  assert.equal(state().form, true);
});
test('a role loading error offers recovery instead of role selection or registration', () => {
  prepare({ roleError: true });
  assert.deepEqual(state(), { form: false, alert: true, rolePicker: false, path: '/masuk' });
});
for (const role of ['buyer', 'admin']) test(role + ' accounts cannot open the self registration wizard', () => {
  prepare({ role });
  assert.equal(state().form, false);
});
