// Run real TSX logic without network or a DOM. React's scheduling/painting is outside this harness.
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.resolve(__dirname, '../..');
const jsx = (type, props, key) => ({ type, props: props || {}, key });
const icons = new Proxy({}, { get: (_, name) => props => jsx('svg', { ...props, 'data-icon': String(name) }) });
const text = node => Array.isArray(node) ? node.map(text).join('') : node && typeof node === 'object' ? text(node.props.children) : node == null || typeof node === 'boolean' ? '' : String(node);
function all(node, predicate) {
  if (Array.isArray(node)) return node.flatMap(child => all(child, predicate));
  if (!node || typeof node !== 'object') return [];
  return [...(predicate(node) ? [node] : []), ...all(node.props.children, predicate)];
}
function expand(node, state, componentKeys, hookContext) {
  if (Array.isArray(node)) return node.map(child => expand(child, state, componentKeys, hookContext));
  if (!node || typeof node !== 'object') return node;
  if (typeof node.type === 'function') {
    const name = node.type.name;
    if (node.key != null) {
      const previous = componentKeys.get(name);
      if (previous !== undefined && previous !== node.key) {
        for (const key of state.keys()) if (key.startsWith(name + '.')) state.delete(key);
      }
      componentKeys.set(name, node.key);
    }
    const previousComponent = hookContext.currentComponent;
    hookContext.currentComponent = previousComponent + '/' + name + (node.key == null ? '' : '#' + node.key);
    hookContext.effectCursors.set(hookContext.currentComponent, 0);
    const result = node.type(node.props);
    const expanded = expand(result, state, componentKeys, hookContext);
    hookContext.currentComponent = previousComponent;
    return expanded;
  }
  return { ...node, props: { ...node.props, children: expand(node.props.children, state, componentKeys, hookContext) } };
}
async function dashboardHarness(initial = {}, api = {}) {
  const { transformWithEsbuild } = await import('vite');
  const sourceRoot = process.env.REWANG_TEST_SOURCE_ROOT || root;
  let source = fs.readFileSync(path.join(sourceRoot, 'RoleDashboards.tsx'), 'utf8');
  const owners = [...source.matchAll(/^(?:export )?(?:default )?function (\w+)/gm)].map(match => ({ name: match[1], start: match.index }));
  const ownerAt = offset => owners.filter(owner => owner.start < offset).at(-1)?.name || 'module';
  source = source.replace(/(const\s*\[\s*(\w+)\s*,[^\]]+\]\s*=\s*)useState/g, (_, prefix, name, offset) => prefix + '__state[' + JSON.stringify(ownerAt(offset) + '.' + name) + ']');
  source = source.replaceAll('import.meta.env', '({})');
  const exports = ['BuyerAccount', 'BuyerClaims', 'AdminAccount', 'AdminClaimsPanel', 'loadAdminClaimPage'].filter(name => new RegExp('function ' + name + '[(]').test(source));
  source += '\nexport {' + exports.join(',') + '};';
  const state = new Map(Object.entries(initial));
  const refs = new Map(); const componentKeys = new Map(); const hookContext = { currentComponent: 'module', effectCursors: new Map() }; const effectDeps = new Map(); let refIndex = 0; let effects = [];
  const states = new Proxy({}, { get: (_, name) => init => {
    if (!state.has(name)) state.set(name, typeof init === 'function' ? init() : init);
    return [state.get(name), value => state.set(name, typeof value === 'function' ? value(state.get(name)) : value)];
  } });
  const react = {
    useMemo: fn => fn(), useCallback: fn => fn, useEffect: (fn, deps) => {
      const owner = hookContext.currentComponent;
      const index = hookContext.effectCursors.get(owner) || 0;
      hookContext.effectCursors.set(owner, index + 1);
      const key = owner + ':' + index;
      const previous = effectDeps.get(key);
      const changed = deps === undefined || !previous || deps.length !== previous.length || deps.some((value, i) => !Object.is(value, previous[i]));
      if (changed) { effectDeps.set(key, deps); effects.push(fn); }
    },
    useRef(value) { const id = refIndex++; if (!refs.has(id)) refs.set(id, { current: value }); return refs.get(id); },
  };
  const imports = {
    react, './lib/supabase': { supabase: api },
    './components/DashboardShell': { DashboardShell: props => jsx('main', { children: props.children }) },
    './lib/notifications': { triggerNotificationEmail() {} }, './AdminWorkerInput': { WorkerListingConsent: () => null },
    './lib/roles': { useUserRole: () => ({ role: 'buyer', loading: false }), getStoredRoleChoice: () => null },
    './components/RolePicker': { RoleDenied: () => null, RolePicker: () => null },
    './lib/wilayah': { emptyWilayah: { districts: {}, kecamatanByKabupaten: {}, kelurahanByKecamatan: {} }, loadWilayah: async () => ({}), wilayahKey: (a,b) => a + '::' + b },
    './lib/job-categories': { loadJobCategories: async () => [] },
    './lib/service-schedule': { SERVICE_DAY_NAMES: ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Minggu'], emptyServiceSchedule: () => ({ timezone: 'Asia/Jakarta', days: ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Minggu'].map((_, i) => ({ day: i + 1, closed: true, start: null, end: null })) }), normalizeServiceSchedule: () => null, describeServiceSchedule: () => 'Belum diatur', serviceScheduleLines: () => [] },
  };
  const compiled = await transformWithEsbuild(source, 'RoleDashboards.tsx', { loader: 'tsx', format: 'cjs', jsx: 'automatic' });
  const module = { exports: {} };
  vm.runInNewContext(compiled.code, {
    module, exports: module.exports, __state: states,
    require(id) { if (id === 'react/jsx-runtime') return { jsx, jsxs: jsx, Fragment: 'fragment' }; if (id === 'lucide-react') return icons; if (Object.hasOwn(imports, id)) return imports[id]; throw new Error('Unexpected import: ' + id); },
    URLSearchParams, URL, Date, console: { error() {}, warn() {} }, window: { location: { replace() {} }, scrollTo() {}, snap: null }, document: { querySelector: () => null },
  }, { filename: 'RoleDashboards.tsx' });
  return {
    state,
    render(name, props) { effects = []; refIndex = 0; hookContext.currentComponent = name; hookContext.effectCursors.set(name, 0); const tree = expand(module.exports[name](props), state, componentKeys, hookContext); hookContext.currentComponent = 'module'; return tree; },
    get effects() { return effects; },
  };
}
const settle = () => new Promise(setImmediate);
module.exports = { dashboardHarness, text, all, settle };
