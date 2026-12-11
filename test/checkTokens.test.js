/**
 * 責務: oz/tools/checkTokens.mjs の assignTo の自動テスト。代入の記号を拾い、比較・アロー関数を拾わないことを確かめる。
 * 文字列の入力だけで確かめる。
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { assignTo } from '../oz/tools/checkTokens.mjs';

/** テストで使う代入される側の式。 */
const TARGET = /(?<![\w$])foo\.bar/;

test('assignTo: 代入の記号を拾う', () => {
  for (const op of ['=', '+=', '-=', '*=', '/=', '%=', '**=', '<<=', '>>=', '>>>=', '&=', '|=', '^=', '&&=', '||=', '??=']) {
    assert.equal(assignTo(TARGET).test(`foo.bar ${op} 1`), true, op);
  }
  assert.equal(assignTo(TARGET).test('foo.bar=1'), true);
});

test('assignTo: ==・===・=>・>=・<=・!= は拾わない', () => {
  for (const op of ['==', '===', '=>', '>=', '<=', '!=', '!==']) {
    assert.equal(assignTo(TARGET).test(`foo.bar ${op} 1`), false, op);
  }
});

test('assignTo: g 付きで、target の式の中身を使う', () => {
  const re = assignTo(TARGET);
  assert.equal(re.flags, 'g');
  assert.equal(re.source.startsWith(TARGET.source), true);
  assert.equal('foo.bar = 1; foo.bar += 2; xfoo.bar = 3'.match(re).length, 2);
});
