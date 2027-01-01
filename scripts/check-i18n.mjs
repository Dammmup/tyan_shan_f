// Every text on screen must exist in every language, and nothing else.
// Usage: node scripts/check-i18n.mjs
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

const LANGUAGES = ['ru', 'kk', 'en'];

/** Keys put together at run time: t(`payment.${method}`) and the like. */
const DYNAMIC = [
  'auditAction',
  'auditTopic',
  'availability',
  'center',
  'fiscal.status',
  'fiscal.type',
  'itemStatus',
  'kitchenStatus',
  'orderStatus',
  'payment',
  'permission',
  'permissionGroup',
  'printStatus',
  'roles',
  'settings.depositMode',
  'settings.fiscalMode',
  'settings.path',
  'stock.kind',
  'tableStatus',
];

const files = (dir) =>
  readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return name === 'locales' ? [] : files(path);
    return /\.tsx?$/.test(name) ? [path] : [];
  });
const flatten = (node, prefix = '') =>
  Object.entries(node).flatMap(([key, value]) =>
    typeof value === 'object' ? flatten(value, `${prefix}${key}.`) : [[prefix + key, value]],
  );

const source = files('src')
  .map((path) => readFileSync(path, 'utf8'))
  .join('\n')
  // Names of form fields look like keys and are not.
  .replace(/getInputProps\([^)]*\)/g, '');
const texts = Object.fromEntries(
  LANGUAGES.map((lang) => [
    lang,
    new Map(flatten(JSON.parse(readFileSync(`src/i18n/locales/${lang}.json`, 'utf8')))),
  ]),
);
const roots = new Set([...texts.ru.keys(), ...DYNAMIC.map((d) => `${d}.`)].map((k) => k.split('.')[0]));

// Any quoted «group.name» whose group is known counts: keys also travel
// through tables such as the map of the back office.
const used = new Set(
  [...source.matchAll(/['"`]([a-zA-Z_]+(?:\.[a-zA-Z_]+)+)['"`]/g)]
    .map((m) => m[1])
    .filter((key) => roots.has(key.split('.')[0])),
);
for (const m of source.matchAll(/\bt\(\s*['"]([^'"]+)['"]/g)) used.add(m[1]);

const isDynamic = (key) =>
  DYNAMIC.some((group) => {
    if (!key.startsWith(`${group}.`)) return false;
    // Means of payment share a group with plain texts; only codes are in capitals.
    return group !== 'payment' || /^[A-Z]+$/.test(key.slice(group.length + 1));
  });
const problems = [];
for (const lang of LANGUAGES) {
  const have = texts[lang];
  for (const key of used) if (!have.has(key)) problems.push(`${lang}: missing ${key}`);
  for (const key of texts.ru.keys()) if (!have.has(key)) problems.push(`${lang}: missing ${key}`);
  for (const key of have.keys()) {
    if (!used.has(key) && !isDynamic(key)) problems.push(`${lang}: unused ${key}`);
    if (!have.get(key).trim()) problems.push(`${lang}: empty ${key}`);
    const marks = (text = '') => (text.match(/{{\w+}}/g) ?? []).sort().join();
    if (texts.ru.has(key) && marks(have.get(key)) !== marks(texts.ru.get(key))) {
      problems.push(`${lang}: other values in ${key}`);
    }
  }
}
for (const line of [...new Set(problems)].sort()) console.log(line);
console.log(problems.length ? `${problems.length} problems` : `All ${texts.ru.size} texts are in place`);
process.exitCode = problems.length ? 1 : 0;
