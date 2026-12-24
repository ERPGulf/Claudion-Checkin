// Renders 2.0 screens beside their design pictures.
//   node tools/preview/shot.mjs B1 B2 B3            English, light
//   node tools/preview/shot.mjs B1 B2 --ar          Arabic, dark
//   node tools/preview/shot.mjs B1 --ar --light     Arabic, light (no design picture)
//   --only   skip the design pictures      --cols 4   pairs per row
//   --tall 1600   height of our render, to see what is below the fold
// Output path is printed. Dev only; never shipped.
import { build } from 'esbuild';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, '../..');
const args = process.argv.slice(2);
const flag = (name) => args.includes(name);
const cols = Number(args[args.indexOf('--cols') + 1]) || 0;
const tall = Number(args[args.indexOf('--tall') + 1]) || 0;
const codes = args.filter((a) => /^[A-Z]\d+[a-z]?$/.test(a));
if (!codes.length) { console.error('Give at least one screen code, e.g. B1'); process.exit(1); }
const lang = flag('--ar') ? 'ar' : 'en';
const dark = flag('--dark') || (lang === 'ar' && !flag('--light'));

const MODULE = { S: ['auth'], H: ['home'], A: ['attendance'], B: ['attendance'], C: ['requests'], D: ['requests'], E: ['hr'], G: ['assistant'], T: ['implementor'], K: ['stock'], F: ['twofactor'], P: ['profile'], N: ['profile'], X: ['system'], Y: ['simple'] };
const modules = [...new Set(codes.flatMap((code) => MODULE[code[0]]))];
const out = join(here, 'out', `${codes[0]}-${codes.at(-1)}-${lang}${dark ? '-dark' : ''}`);
mkdirSync(out, { recursive: true });

const stub = (file) => ({ path: join(here, 'stubs', file) });
const web = join(here, 'node_modules/react-native-web');
const KEEP = /^(react|react\/.*|react-is|i18next|react-i18next|date-fns|date-fns\/.*|@babel\/runtime\/.*|scheduler|void-elements|html-parse-stringify|use-sync-external-store.*|@reduxjs\/toolkit.*|redux.*|react-redux|immer|reselect|@tanstack\/.*|axios|events|buffer|base64-js|ieee754|@noble\/.*)$/;
const aliases = {
  name: 'aliases',
  setup(b) {
    b.onResolve({ filter: /^react-native$/ }, () => ({ path: join(web, 'dist/index.js') }));
    b.onResolve({ filter: /^react-dom(\/.*)?$/ }, (a) => ({ path: join(here, 'node_modules', a.path === 'react-dom' ? 'react-dom/index.js' : `${a.path}.js`) }));
    b.onResolve({ filter: /^@expo\/vector-icons(\/Ionicons)?$/ }, () => stub('icons.js'));
    b.onResolve({ filter: /^react-native-safe-area-context$/ }, () => stub('safearea.js'));
    b.onResolve({ filter: /^@react-navigation\/native$/ }, () => stub('navigation.js'));
    b.onResolve({ filter: /^expo-localization$/ }, () => stub('localization.js'));
    b.onResolve({ filter: /async-storage/ }, () => stub('storage.js'));
    b.onResolve({ filter: /^[^./]/ }, (a) => {
      if (a.importer.includes('/tools/preview/node_modules/') || KEEP.test(a.path) || a.path.startsWith('@expo/vector-icons/build') || a.importer.includes('/node_modules/') || a.path.startsWith('/')) return undefined;
      return stub('any.js');
    });
  },
};

// On the web `textAlign` is physical, so the native right-to-left flip is undone here.
const rtlText = { name: 'rtl-text', setup(b) { b.onLoad({ filter: /localization\/LocalizedText\.jsx$/ }, (a) => ({ loader: 'jsx', contents: readFileSync(a.path, 'utf8').replace("physicalAlign === 'left' ? 'right' : 'left'", 'physicalAlign') })); } };

const entry = `
import React from 'react';
import { createRoot } from 'react-dom/client';
import { View } from 'react-native';
import { setLanguage } from '${root}/localization';
import { setMode } from '${root}/settings/appearance';
${modules.map((m, i) => `import g${i} from '${root}/v2/modules/${m}/gallery';`).join('\n')}
const q = new URLSearchParams(location.search);
const all = Object.assign({}, ${modules.map((_, i) => `g${i}`).join(', ')});
(async () => {
  document.documentElement.dir = q.get('lang') === 'ar' ? 'rtl' : 'ltr';
  try { await setLanguage(q.get('lang')); } catch (e) { console.error(e); }
  try { await setMode(q.get('dark') === '1' ? 'dark' : 'light'); } catch (e) { console.error(e); }
  await document.fonts.ready;
  const make = all[q.get('code')];
  class Guard extends React.Component { state = {}; static getDerivedStateFromError(error) { return { error }; } render() { return this.state.error ? <pre style={{ color: 'red', whiteSpace: 'pre-wrap', padding: 60 }}>{String(this.state.error.stack).slice(0, 1500)}</pre> : this.props.children; } }
  createRoot(document.getElementById('root')).render(<Guard><View style={{ flex: 1 }}>{make ? (typeof make === 'function' ? React.createElement(make) : make) : <pre style={{ padding: 60 }}>No gallery entry for {q.get('code')}</pre>}</View></Guard>);
})();
`;
writeFileSync(join(out, 'entry.jsx'), entry);
await build({
  entryPoints: [join(out, 'entry.jsx')], outfile: join(out, 'app.js'), bundle: true, format: 'iife', platform: 'browser', logLevel: 'error',
  jsx: 'automatic', nodePaths: [join(root, 'node_modules'), join(here, 'node_modules')], plugins: [rtlText, aliases], conditions: ['browser'], mainFields: ['browser', 'module', 'main'],
  resolveExtensions: ['.web.js', '.web.jsx', '.ios.js', '.js', '.jsx', '.ts', '.tsx', '.json'],
  loader: { '.js': 'jsx', '.ttf': 'empty', '.png': 'dataurl', '.jpg': 'dataurl', '.webp': 'dataurl', '.svg': 'dataurl', '.lottie': 'empty' },
  define: { __DEV__: 'true', 'process.env.NODE_ENV': '"development"', 'process.env.EXPO_PUBLIC_V2_SAMPLE_DATA': '"1"', global: 'window', 'process.env.EXPO_OS': '"ios"' },
  banner: { js: 'window.process = window.process || { env: {} }; window.requestAnimationFrame = (f) => setTimeout(() => f(performance.now()), 16); window.cancelAnimationFrame = clearTimeout;' },
});

const fontDir = join(root, 'assets/fonts');
const faces = readdirSync(fontDir).filter((f) => f.endsWith('.ttf')).map((f) => [f.replace('.ttf', ''), join(fontDir, f)]);
for (const set of ['Ionicons', 'MaterialCommunityIcons']) faces.push([set, join(root, `node_modules/@expo/vector-icons/build/vendor/react-native-vector-icons/Fonts/${set}.ttf`)]);
const css = faces.map(([n, f]) => `@font-face{font-family:'${n}';src:url('${pathToFileURL(f)}')}`).join('');
writeFileSync(join(out, 'screen.html'), `<!doctype html><meta charset=utf-8><style>${css}html,body,#root{margin:0;height:100%;display:flex;flex:1;flex-direction:column;overflow:hidden}*{scrollbar-width:none}</style>${faces.map(([n]) => `<i style="font-family:'${n}';position:absolute;opacity:0">a</i>`).join('')}<div id=root></div><script src=app.js></script>`);

const refFor = (code) => { const p = join(root, `docs/claudion-2/ref/${lang === 'ar' ? 'ar-dark' : 'en-light'}/${code}.png`); return existsSync(p) ? p : null; };
const showRef = !flag('--only') && (lang === 'ar' ? dark : !dark);
let tallest = 852;
const cells = codes.map((code) => {
  const ref = refFor(code);
  const bytes = ref && readFileSync(ref);
  const [w, h] = bytes ? [bytes.readUInt32BE(16), bytes.readUInt32BE(20)] : [393, 852];
  const mine = flag('--tall') && tall ? tall : h;
  tallest = Math.max(tallest, h, mine);
  const ours = `<iframe src="screen.html?code=${code}&lang=${lang}&dark=${dark ? 1 : 0}" width=${w} height=${mine} frameborder=0></iframe>`;
  return `<figure><figcaption>${code}${showRef ? ' &nbsp; design | ours' : ''}</figcaption>${showRef && ref ? `<img src="${pathToFileURL(ref)}" width=${w}>` : ''}${ours}</figure>`;
});
const perCell = showRef ? 2 : 1;
const perRow = cols || Math.min(codes.length, showRef ? 3 : 5);
const rows = Math.ceil(codes.length / perRow);
writeFileSync(join(out, 'sheet.html'), `<!doctype html><meta charset=utf-8><style>body{margin:0;background:#8d8d8d;display:grid;grid-template-columns:repeat(${perRow},max-content);gap:16px;padding:8px}figure{margin:0;display:grid;grid-template-columns:repeat(${perCell},max-content);gap:6px;align-items:start}figcaption{grid-column:1/-1;font:600 16px sans-serif}iframe{background:#fff}</style>${cells.join('')}`);
const png = join(out, 'sheet.png');
const width = perRow * (perCell * 399 + 16) + 8;
execFileSync('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', [
  '--headless=new', '--disable-gpu', '--hide-scrollbars', '--allow-file-access-from-files', `--user-data-dir=${join(out, 'chrome')}`,
  '--virtual-time-budget=6000', `--window-size=${width},${rows * (tallest + 40) + 16}`, `--screenshot=${png}`, pathToFileURL(join(out, 'sheet.html')).href,
], { stdio: 'ignore', timeout: 60000 });
console.log(png);
