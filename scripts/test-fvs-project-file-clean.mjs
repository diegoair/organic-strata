#!/usr/bin/env node
// FVS — an opened .fvs file is checked and cleaned before any of it is stored (Dec 4, 2026, pre-launch review): a colour
// is written into fill="…" and the boards are drawn with innerHTML, so a file could run code in whoever opened it.
// fvs/js/project.js cleanProjectFile + engine/07-library.js hexKey. No browser. Usage:
// node scripts/test-fvs-project-file-clean.mjs
globalThis.Organica = { store: () => ({ read: () => ({}), peek: () => ({}), write() {}, onSync() {}, pull: async () => ({}) }) };
globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
globalThis.window = globalThis; globalThis.addEventListener = () => {}; globalThis.document = { addEventListener() {}, documentElement: {} };
const { cleanProjectFile, FILE_TOOL } = await import('../fvs/js/project.js');

let bad = 0, n = 0;
const ck = (name, ok, got) => { n++; if (!ok) bad++; console.log((ok ? '  ✓ ' : '  ✗ ') + name + (ok ? '' : ' — ' + JSON.stringify(got))); };
const EVIL = '#000" onload="alert(1)';

const file = {
  tool: FILE_TOOL, name: 'Poster "A" 04.12.26',
  boards: {
    'fvs-elements': { e1: { name: 'Poster "A"', palette: { colors: ['#123456', EVIL, 'var(--ink)'], paperColor: '"><script>x()</script>' }, sectionColor: 'lilac' } },
    'fvs-symbol-work': { s1: { work: { cells: [{ color: 'rgb(1, 2, 3)', ownPaper: EVIL, ownColors: ['#abc', EVIL] }] } } },
  },
  library: { component: { 'Comp': { colors: [EVIL], paperColor: 'none', inkShades: { '#000000': { mode: 'gradient' } } } }, element: {} },
};
const out = cleanProjectFile(JSON.parse(JSON.stringify(file)));
const pal = out.boards['fvs-elements'].e1.palette, cell = out.boards['fvs-symbol-work'].s1.work.cells[0];
ck('a real hex stays', pal.colors[0] === '#123456', pal.colors);
ck('an attribute break-out in colors becomes black', pal.colors[1] === '#000000', pal.colors);
ck('var(--ink) stays', pal.colors[2] === 'var(--ink)', pal.colors);
ck('a script in paperColor becomes black', pal.paperColor === '#000000', pal.paperColor);
ck('a section colour keyword stays', out.boards['fvs-elements'].e1.sectionColor === 'lilac');
ck('rgb() stays', cell.color === 'rgb(1, 2, 3)', cell);
ck('ownPaper / ownColors are cleaned', cell.ownPaper === '#000000' && cell.ownColors[1] === '#000000' && cell.ownColors[0] === '#abc', cell);
ck('library colours are cleaned', out.library.component.Comp.colors[0] === '#000000' && out.library.component.Comp.paperColor === 'none', out.library);
ck('a name keeps its quotes (escaped where it is drawn)', out.boards['fvs-elements'].e1.name === 'Poster "A"');
ck('a non-colour key nested under a shade is untouched', out.library.component.Comp.inkShades['#000000'].mode === 'gradient', out.library.component.Comp.inkShades);

const proto = JSON.parse('{"tool":"' + FILE_TOOL + '","boards":{"fvs-elements":{"__proto__":{"polluted":1},"e1":{"name":"x"}}}}');
const p2 = cleanProjectFile(proto);
ck('__proto__ keys are dropped', p2 && !Object.prototype.hasOwnProperty.call(p2.boards['fvs-elements'], '__proto__') && ({}).polluted === undefined, p2);
ck('not a project file → null', cleanProjectFile({ tool: 'other', boards: {} }) === null);
ck('a board that is not a record → null', cleanProjectFile({ tool: FILE_TOOL, boards: { 'fvs-elements': [1, 2] } }) === null);
ck('a library entry that is not a record → null', cleanProjectFile({ tool: FILE_TOOL, boards: {}, library: { component: { a: 'x' } } }) === null);
ck('boards as a string → null', cleanProjectFile({ tool: FILE_TOOL, boards: 'x' }) === null);

const { hexKey } = await import('../fvs/js/engine/07-library.js').catch(() => ({}));
if (hexKey) {
  ck('hexKey: #abc → #aabbcc', hexKey('#ABC') === '#aabbcc');
  ck('hexKey: a break-out → black', hexKey(EVIL) === '#000000');
  ck("hexKey: '' stays ''", hexKey('') === '');
  ck('hexKey: none stays', hexKey('none') === 'none');
} else console.log('  · hexKey not importable outside the page — covered by the regression suite');

console.log(bad ? `project file clean: FAIL — ${bad} of ${n}` : `project file clean: PASS — ${n} checks`);
process.exit(bad ? 1 : 0);
