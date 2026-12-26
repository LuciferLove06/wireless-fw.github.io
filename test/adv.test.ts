import test from 'node:test';
import assert from 'node:assert/strict';
import { parseAdv, parseHex, render, SAMPLE } from '../src/lib/adv.ts';

const p = (s: string) => parseAdv(parseHex(s).bytes);

test('範例封包', () => {
  const f = p(SAMPLE);
  assert.equal(parseHex(SAMPLE).bytes.length, 29);
  assert.deepEqual(f.map((x) => x.kind), ['flags', 'name', 'uuid', 'other', 'maker']);
  assert.equal(f[1].value, 'wireless-fw');
  assert.match(f[2].value, /0x180F（Battery）/);
  assert.equal(f[3].value, '0 dBm');
  assert.match(f[4].value, /0x0059（Nordic/);
});
test('有號發射功率', () => assert.equal(p('020AF4')[0].value, '-12 dBm'));
test('128-bit UUID 反轉（Nordic UART Service）', () =>
  assert.equal(p('11079ECADC240EE5A9E093F3A3B50100406E')[0].value, '6e400001-b5a3-f393-e0a9-e50e24dcca9e'));
test('接受 0x、冒號、逗號', () => assert.deepEqual(parseHex('0x02:01,06').bytes, [2, 1, 6]));
test('錯誤輸入', () => {
  assert.ok(parseHex('0G').error);
  assert.ok(parseHex('020').error);
  assert.ok(parseHex('').error);
  assert.equal(p('050906')[0].kind, 'bad');
  assert.equal(p('0201060000').at(-1)!.kind, 'other');
  assert.equal(p('0201060001').at(-1)!.kind, 'bad');
  assert.equal(p('0201')[0].kind, 'bad');
  assert.equal(p('0101')[0].kind, 'bad');
});
test('名稱會跳脫 HTML', () => assert.ok(!render('04093C623E').includes('<b>')));
