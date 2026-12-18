// Rebuilds the screen tables in docs/claudion-2/TRACKER.md from docs/claudion-2/progress/*.json.
//   node tools/preview/tracker.mjs
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const docs = resolve(dirname(fileURLToPath(import.meta.url)), '../../docs/claudion-2');
const file = join(docs, 'TRACKER.md');
const NAMES = { auth: 'Sign-in', home: 'Home', attendance: 'Attendance and checking in', requests: 'Automatic attendance and requests', hr: 'HR self-service', assistant: 'AI assistant', implementor: 'Implementor', stock: 'Stock', twofactor: 'Two-factor', profile: 'Profile and notifications', system: 'App-wide states' };
const all = readdirSync(join(docs, 'progress')).filter((f) => f.endsWith('.json')).map((f) => [f.slice(0, -5), JSON.parse(readFileSync(join(docs, 'progress', f), 'utf8'))]);
const order = Object.keys(NAMES);
all.sort((a, b) => order.indexOf(a[0]) - order.indexOf(b[0]));
const count = (screens, key, values) => screens.filter((s) => values.includes(s[key])).length;
const total = all.flatMap(([, s]) => Object.values(s));
const line = (name, s) => `| ${name} | ${s.length} | ${count(s, 'ui', ['built', 'checked'])} | ${count(s, 'ui', ['checked'])} | ${count(s, 'data', ['live', 'none'])} | ${count(s, 'data', ['partial'])} | ${count(s, 'data', ['sample'])} |`;
const summary = ['| Module | Screens | Built | Checked against design | Works now | Partly | Sample data only |', '| --- | --- | --- | --- | --- | --- | --- |', ...all.map(([m, s]) => line(NAMES[m] || m, Object.values(s))), line('**Total**', total)].join('\n');
const tables = all.map(([m, s]) => `### ${NAMES[m] || m}\n\n| Code | Screen | UI | Data | Note |\n| --- | --- | --- | --- | --- |\n${Object.entries(s).map(([code, v]) => `| ${code} | ${v.title} | ${v.ui} | ${v.data} | ${(v.note || '').replace(/\|/g, '/')} |`).join('\n')}`).join('\n\n');
const put = (text, name, body) => text.replace(new RegExp(`(<!-- ${name} -->)[\\s\\S]*?(<!-- /${name} -->)`), (_, a, b) => `${a}\n${body}\n${b}`);
writeFileSync(file, put(put(readFileSync(file, 'utf8'), 'summary', summary), 'screens', tables));
console.log(`${total.length} screens: ${count(total, 'ui', ['built', 'checked'])} built, ${count(total, 'ui', ['checked'])} checked, ${count(total, 'data', ['live', 'none'])} working now`);
