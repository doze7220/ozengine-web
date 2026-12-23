/**
 * 責務: oz/tools/checkGame.mjs の標準の決まり（語・エンジンの内部の import の拒否・HTML の参照先）と表の検査の自動テスト。
 * ゲームの表の項目がそのまま渡ることも確かめる。表をテストの中で作り、標準の決まりを当てるゲーム側の範囲 GAME_SCOPE を土台と違う範囲で渡して、文字列の入力だけで確かめる。
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PATTERNS, checkGameFiles, defineRules, withStandardRules } from '../oz/tools/checkGame.mjs';

/**
 * ゲームの表を作る（`extra` の項目を足す。標準の決まりを当てる範囲は `src/` の下）。
 * @param {Object} extra 足す項目
 * @returns {Object} 凍結したゲームの表
 */
function table(extra = {}) {
  return defineRules({
    SOURCE_ROOTS: ['src', 'lib'],
    SOURCE_EXTENSIONS: ['.js'],
    GAME_SCOPE: ['src/**'],
    HTML_FILES: ['page.html'],
    IMPORT_MAP: { oz: 'oz/index.js', 'oz/three': 'oz/three/index.js', three: 'oz/three/vendor/three.module.js' },
    ...extra,
  });
}

/**
 * 検査の結果を `パス:行 決まりの名前` の文字列の配列にする。
 * @param {{ path: string, text: string }[]} files 入力
 * @param {Object} rules ゲームの表
 * @returns {string[]} 結果の並びのまま
 */
function run(files, rules = table()) {
  return checkGameFiles(files, rules).map((v) => `${v.path}:${v.line} ${v.rule}`);
}

/**
 * 1行の本文だけの JS の入力を作る（責務定義は検査しない表で使う）。
 * @param {string} path パス
 * @param {string} line 本文の1行
 * @returns {{ path: string, text: string }} 入力
 */
function js(path, line) {
  return { path, text: `${line}\n` };
}

test('標準の語: 5種の決まりが GAME_SCOPE の範囲に当たる', () => {
  const cases = [
    ['const s = localStorage.getItem("a");', '責務の持ち主'],
    ['const c = new AudioContext();', '責務の持ち主'],
    ['const c = new webkitAudioContext();', '責務の持ち主'],
    ['requestAnimationFrame(f);', '利用側の基礎処理'],
    ['document.addEventListener("a", f);', '利用側の基礎処理'],
    ['const x = c.getContext("2d");', '利用側の基礎処理'],
    ['const t = performance.now();', '時間の取得'],
    ['const t = Date.now();', '時間の取得'],
    ['const t = new Date();', '時間の取得'],
    ['const t = e.timeStamp;', '時間の取得'],
    ['const t = ctx.currentTime;', '時間の取得'],
    ['window.foo = 1;', 'windowへの追加'],
    ['window["foo"] = 1;', 'windowへの追加'],
    ['Object.defineProperty(window, "foo", {});', 'windowへの追加'],
  ];
  for (const [line, rule] of cases) {
    assert.deepEqual(run([js('src/a.js', line)]), [`src/a.js:1 ${rule}`], line);
  }
});

test('標準の語: GAME_SCOPE の外・コメント・引数のある new Date には当たらない', () => {
  const rules = table();
  assert.deepEqual(run([js('lib/a.js', 'const s = localStorage; window.x = 1; Date.now();')], rules), []);
  assert.deepEqual(run([js('src/a.js', '// localStorage Date.now()\nconst d = new Date(0); const k = window.x === 1;')], rules), []);
});

test('標準の語: ゲームの表の FORBIDDEN_TOKENS が空でも当たる（外せない）', () => {
  const rules = table({ FORBIDDEN_TOKENS: [] });
  assert.deepEqual(run([js('src/a.js', 'const s = localStorage;')], rules), ['src/a.js:1 責務の持ち主']);
});

test('標準の語: ゲームの表の allowedIn では外せない（足した行は別に効く）', () => {
  const extra = [{ rule: '独自', scope: ['src/**'], allowedIn: ['src/a.js'], patterns: [/(?<![\w$])foo(?![\w$])/g], message: 'foo' }];
  const rules = table({ FORBIDDEN_TOKENS: extra });
  assert.deepEqual(run([js('src/a.js', 'const s = localStorage; foo();')], rules), ['src/a.js:1 責務の持ち主']);
  assert.deepEqual(run([js('src/b.js', 'foo();')], rules), ['src/b.js:1 独自']);
});

test('エンジンの内部の import の拒否: 入口以外の oz/ の中は違反、入口と範囲の中・外は合格', () => {
  const rules = table({ DEPENDENCIES: [{ from: 'src/**', allow: ['oz/**', 'src/**'] }] });
  const bad = ['oz/src/Time.js', 'oz/three/src/X.js', 'oz/tools/checkRunner.mjs', 'oz/three/vendor/three.module.js'];
  for (const target of bad) {
    const rel = `../${target}`;
    assert.deepEqual(run([js('src/a.js', `import "${rel}";`)], rules), ['src/a.js:1 importの向き'], target);
  }
  assert.deepEqual(run([js('src/a.js', 'import "three";')], rules), ['src/a.js:1 importの向き']);
  assert.deepEqual(run([js('src/a.js', 'import "oz"; import "oz/three"; import "../oz/index.js"; import "./b.js";')], rules), []);
  assert.deepEqual(run([js('lib/a.js', 'import "../oz/src/Time.js";')], rules), []);
});

test('エンジンの内部の import の拒否: DEPENDENCIES の行が無いファイルにも当たり、違反は1つの import に1件だけ', () => {
  assert.deepEqual(run([js('src/a.js', 'import "../oz/src/Time.js";')]), ['src/a.js:1 importの向き']);
  const rules = table({ DEPENDENCIES: [{ from: 'src/**', allow: ['src/**'] }] });
  assert.equal(checkGameFiles([js('src/a.js', 'import "../oz/src/Time.js";')], rules).length, 1);
});

test('HTML の参照先: tools/・oz/tools/ は違反、ほかは合格（ゲームの表に HTML_FORBIDDEN_REFS が無くても当たる）', () => {
  const html = (body) => ({ path: 'page.html', text: `<!-- 責務: テスト -->\n${body}\n` });
  assert.deepEqual(run([html('<script type="module" src="./tools/check.mjs"></script>')]), ['page.html:2 importの向き']);
  assert.deepEqual(run([html('<script type="module" src="./oz/tools/checkGame.mjs"></script>')]), ['page.html:2 importの向き']);
  assert.deepEqual(run([html('<script type="module" src="./src/main.js"></script>')]), []);
});

test('表の検査: GAME_SCOPE が無い・空・oz/ の中だと Error', () => {
  const noScope = defineRules({ SOURCE_ROOTS: ['src'], SOURCE_EXTENSIONS: ['.js'] });
  assert.throws(() => withStandardRules(noScope), /GAME_SCOPE/);
  assert.throws(() => run([], table({ GAME_SCOPE: [] })), /GAME_SCOPE/);
  assert.throws(() => run([], table({ GAME_SCOPE: ['oz/**'] })), /GAME_SCOPE/);
  assert.throws(() => run([], table({ GAME_SCOPE: ['./oz/src/**'] })), /GAME_SCOPE/);
});

test('表の検査: SOURCE_ROOTS に oz・oz/ の中・.・空文字があると Error', () => {
  for (const roots of [['oz'], ['src', 'oz/three'], ['./oz'], ['.'], [''], ['oz/']]) {
    assert.throws(() => run([], table({ SOURCE_ROOTS: roots })), /SOURCE_ROOTS/, JSON.stringify(roots));
  }
  assert.deepEqual(run([], table({ SOURCE_ROOTS: ['src', 'ozone'] })), []);
});

test('表の検査: 知らない項目名・必須の項目が無いと Error（checkRunner の検査に渡る）', () => {
  assert.throws(() => run([], table({ HEADS: {} })), /HEADS/);
  assert.throws(() => run([], defineRules({ SOURCE_EXTENSIONS: ['.js'], GAME_SCOPE: ['src/**'] })), /SOURCE_ROOTS/);
});

test('withStandardRules: GAME_SCOPE を取り除き、ゲームの表を変えない', () => {
  const rules = table();
  const merged = withStandardRules(rules);
  assert.equal('GAME_SCOPE' in merged, false);
  assert.equal(rules.GAME_SCOPE[0], 'src/**');
  assert.equal(merged.FORBIDDEN_TOKENS.length, 5);
  assert.equal(merged.DENIED_IMPORTS.length, 1);
});

test('ゲームの表の FORBIDDEN_LITERALS: そのまま当たり（範囲の中の違反・allowedIn の合格）、withStandardRules は足さない', () => {
  const literals = [{ rule: '値の持ち主', scope: ['src/**'], allowedIn: ['src/keys.js'], patterns: [/Key[A-Z]/], message: 'キーの値は keys.js だけ' }];
  const rules = table({ FORBIDDEN_LITERALS: literals });
  assert.deepEqual(run([js('src/a.js', "const k = 'KeyA';")], rules), ['src/a.js:1 値の持ち主']);
  assert.deepEqual(run([js('src/keys.js', "const k = 'KeyA';")], rules), []);
  assert.deepEqual(run([js('lib/b.js', "const k = 'KeyA';")], rules), []);
  assert.deepEqual(withStandardRules(rules).FORBIDDEN_LITERALS, literals);
  assert.equal(withStandardRules(table()).FORBIDDEN_LITERALS, undefined);
});

test('ゲームの表の HTML_ALLOWED_REFS: 一覧の外の参照先は違反、tools/・oz/tools/ を入れても参照してはいけない先の違反1件だけ', () => {
  const html = (body) => ({ path: 'page.html', text: `<!-- 責務: テスト -->\n${body}\n` });
  const rules = table({ HTML_ALLOWED_REFS: ['src/**'] });
  assert.deepEqual(run([html('<script type="module" src="./src/main.js"></script>')], rules), []);
  assert.deepEqual(run([html('<script type="module" src="./other/x.js"></script>')], rules), ['page.html:2 importの向き']);
  const both = table({ HTML_ALLOWED_REFS: ['src/**', 'tools/**', 'oz/tools/**'] });
  for (const src of ['./tools/check.mjs', './oz/tools/checkGame.mjs']) {
    const vs = checkGameFiles([html(`<script type="module" src="${src}"></script>`)], both);
    assert.equal(vs.length, 1, src);
    assert.ok(vs[0].message.includes('参照してはいけない範囲'), vs[0].message);
  }
});

test('時間の取得: 違反の文に Engine.today() が出る', () => {
  const files = [js('src/a.js', 'const d = new Date();'), js('src/b.js', 'const t = Date.now();')];
  const vs = checkGameFiles(files, table());
  assert.equal(vs.length, 2);
  for (const v of vs) {
    assert.equal(v.rule, '時間の取得');
    assert.ok(v.message.includes('Engine.today()'), v.message);
  }
});

test('PATTERNS: new Date() は deviceDate にあり、time には無い', () => {
  const hit = (list, text) => list.some((re) => text.match(new RegExp(re.source, re.flags)) !== null);
  assert.ok(hit(PATTERNS.deviceDate, 'const a = new Date();'));
  assert.ok(hit(PATTERNS.deviceDate, 'const a = new Date( );'));
  assert.ok(!hit(PATTERNS.deviceDate, 'const a = new Date(0);'));
  assert.ok(!hit(PATTERNS.time, 'const a = new Date();'));
  assert.ok(!hit(PATTERNS.time, 'const a = new Date( );'));
});

test('PATTERNS: 凍結され、式はすべて g 付き', () => {
  assert.ok(Object.isFrozen(PATTERNS));
  for (const list of Object.values(PATTERNS)) {
    assert.ok(Object.isFrozen(list));
    for (const re of list) assert.ok(re.global);
  }
});

test('エンジンの内部の import の拒否: 音だけの入口 oz/sound.js は違反、oz/index.js は合格', () => {
  const rules = table({ GAME_SCOPE: ['js/**'], SOURCE_ROOTS: ['js'] });
  assert.deepEqual(run([js('js/a.js', 'import "../oz/sound.js";')], rules), ['js/a.js:1 importの向き']);
  assert.deepEqual(run([js('js/a.js', 'import "../oz/index.js";')], rules), []);
});
