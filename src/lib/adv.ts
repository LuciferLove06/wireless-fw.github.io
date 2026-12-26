// BLE 廣播資料（AdvData）解析：一連串 [長度][類型][內容] 的 AD structure。
export type Kind = 'flags' | 'name' | 'uuid' | 'maker' | 'other' | 'bad';
export interface Field {
  bytes: number[];
  kind: Kind;
  title: string;
  value: string;
  note: string;
}

const hex = (n: number, w = 2) => n.toString(16).toUpperCase().padStart(w, '0');
const le = (b: number[]) => b.reduceRight((a, x) => a * 256 + x, 0);

const SERVICES: Record<number, string> = {
  0x1800: 'Generic Access', 0x1801: 'Generic Attribute', 0x180a: 'Device Information',
  0x180d: 'Heart Rate', 0x180f: 'Battery', 0x1812: 'Human Interface Device',
  0x181a: 'Environmental Sensing',
};
const COMPANIES: Record<number, string> = {
  0x0006: 'Microsoft', 0x000d: 'Texas Instruments', 0x004c: 'Apple',
  0x0059: 'Nordic Semiconductor', 0xffff: '測試用，不可用於量產',
};
const FLAGS = [
  'LE Limited Discoverable', 'LE General Discoverable', '不支援 BR/EDR（傳統藍牙）',
  '同時支援 LE 與 BR/EDR（Controller）', '同時支援 LE 與 BR/EDR（Host，舊版定義）',
];

export function parseHex(input: string): { bytes: number[]; error?: string } {
  const s = input.replace(/0x/gi, '').replace(/[\s,:\-]/g, '');
  if (!s) return { bytes: [], error: '貼上十六進位資料後，結果會顯示在這裡。' };
  const bad = s.match(/[^0-9a-f]/i);
  if (bad) return { bytes: [], error: `「${bad[0]}」不是十六進位字元，請刪掉後再試。` };
  if (s.length % 2) return { bytes: [], error: '位數是奇數，少了半個 byte。請檢查有沒有漏複製。' };
  return { bytes: s.match(/../g)!.map((x) => parseInt(x, 16)) };
}

const uuid16 = (v: number) => `0x${hex(v, 4)}${SERVICES[v] ? `（${SERVICES[v]}）` : ''}`;
const uuid128 = (b: number[]) => {
  const s = [...b].reverse().map((x) => hex(x)).join('').toLowerCase();
  return [s.slice(0, 8), s.slice(8, 12), s.slice(12, 16), s.slice(16, 20), s.slice(20)].join('-');
};
const chunks = (b: number[], n: number) =>
  Array.from({ length: b.length / n }, (_, i) => b.slice(i * n, i * n + n));
const raw = (b: number[]) => b.map((x) => hex(x)).join(' ') || '（空）';

function decode(type: number, d: number[]): Omit<Field, 'bytes'> {
  const wrong = (title: string, need: string): Omit<Field, 'bytes'> => ({
    kind: 'bad', title, value: `長度不對：${raw(d)}`, note: `這個類型的內容必須是 ${need}。`,
  });
  switch (type) {
    case 0x01: {
      if (!d.length) return wrong('Flags', '至少 1 byte');
      const on = FLAGS.filter((_, i) => d[0] & (1 << i));
      return { kind: 'flags', title: 'Flags', value: on.join('、') || '沒有任何旗標', note: '告訴掃描端這個裝置能不能被搜尋到，以及支不支援傳統藍牙。' };
    }
    case 0x02: case 0x03: case 0x06: case 0x07: {
      const n = type < 4 ? 2 : 16;
      const title = `${n * 8}-bit 服務 UUID（${type % 2 ? '完整清單' : '部分清單'}）`;
      if (d.length % n) return wrong(title, `${n} bytes 的倍數`);
      return {
        kind: 'uuid', title, note: '以 little-endian 傳送，所以 byte 順序和文件上寫的相反。',
        value: chunks(d, n).map((c) => (n === 2 ? uuid16(le(c)) : uuid128(c))).join('、') || '空清單',
      };
    }
    case 0x08: case 0x09:
      return {
        kind: 'name', title: type === 9 ? '完整裝置名稱' : '縮短的裝置名稱',
        value: new TextDecoder().decode(new Uint8Array(d)) || '（空）',
        note: '以 UTF-8 編碼。中文名稱每個字通常要 3 bytes，很快就會用完空間。',
      };
    case 0x0a:
      if (d.length !== 1) return wrong('發射功率', '1 byte');
      return { kind: 'other', title: '發射功率', value: `${(d[0] << 24) >> 24} dBm`, note: '有號數。搭配 RSSI 可以估計路徑損耗。' };
    case 0x16:
      if (d.length < 2) return wrong('服務資料（16-bit UUID）', '至少 2 bytes');
      return { kind: 'uuid', title: '服務資料（16-bit UUID）', value: `${uuid16(le(d.slice(0, 2)))}，資料 ${raw(d.slice(2))}`, note: '前 2 bytes 是服務 UUID，後面的格式由該服務定義。' };
    case 0x19:
      if (d.length !== 2) return wrong('外觀', '2 bytes');
      return { kind: 'other', title: '外觀（Appearance）', value: `0x${hex(le(d), 4)}`, note: '手機可以依這個值決定要顯示什麼圖示。' };
    case 0xff: {
      if (d.length < 2) return wrong('廠商自訂資料', '至少 2 bytes');
      const id = le(d.slice(0, 2));
      return { kind: 'maker', title: '廠商自訂資料', value: `公司代碼 0x${hex(id, 4)}${COMPANIES[id] ? `（${COMPANIES[id]}）` : ''}，資料 ${raw(d.slice(2))}`, note: '前 2 bytes 是公司代碼（little-endian），後面的格式由廠商自己決定。' };
    }
    default:
      return { kind: 'other', title: `類型 0x${hex(type)}`, value: raw(d), note: '這個工具還沒有解讀這個類型，先顯示原始內容。' };
  }
}

export function parseAdv(b: number[]): Field[] {
  const out: Field[] = [];
  for (let i = 0; i < b.length; ) {
    const len = b[i];
    if (len === 0) {
      const rest = b.slice(i);
      const clean = rest.every((x) => x === 0);
      out.push({
        bytes: rest, kind: clean ? 'other' : 'bad', title: '資料提早結束', value: `剩下 ${rest.length} bytes 不解析`,
        note: clean ? '長度為 0 代表後面沒有資料了，剩下的都是補零。' : '長度為 0 代表後面沒有資料，但後面還有非零的 byte，封包可能組錯了。',
      });
      break;
    }
    const chunk = b.slice(i, i + 1 + len);
    if (chunk.length < 1 + len) {
      out.push({
        bytes: chunk, kind: 'bad', title: '長度超出範圍', value: `長度欄位寫 ${len}，後面只剩 ${chunk.length - 1} bytes`,
        note: '長度要包含類型那 1 byte，但不包含長度欄位自己。這是組廣播封包時很常見的錯誤。',
      });
      break;
    }
    out.push({ bytes: chunk, ...decode(chunk[1], chunk.slice(2)) });
    i += 1 + len;
  }
  return out;
}

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

export function render(input: string): string {
  const { bytes, error } = parseHex(input);
  if (error) return `<p class="pkt-msg">${esc(error)}</p>`;
  const fields = parseAdv(bytes);
  const strip = fields.map((f, i) =>
    `<button type="button" class="pkt-seg" data-kind="${f.kind}" data-i="${i}" aria-pressed="false" aria-label="${esc(f.title)}，${f.bytes.length} bytes">${f.bytes.map((x) => `<span>${hex(x)}</span>`).join('')}</button>`).join('');
  const rows = fields.map((f, i) =>
    `<div class="pkt-row" data-kind="${f.kind}" data-i="${i}"><dt>${esc(f.title)}</dt><dd><strong>${esc(f.value)}</strong><span>${esc(f.note)}</span></dd></div>`).join('');
  const size = bytes.length > 31
    ? `共 ${bytes.length} bytes，超過傳統廣播的 31 bytes 上限，需要用延伸廣播，或把部分資料移到 scan response。`
    : `共 ${bytes.length} bytes，傳統廣播上限 31 bytes，還剩 ${31 - bytes.length}。`;
  return `<div class="pkt-strip">${strip}</div><p class="pkt-msg">${size}</p><dl class="pkt-rows">${rows}</dl>`;
}

export const SAMPLE =
  '02 01 06 0C 09 77 69 72 65 6C 65 73 73 2D 66 77 03 03 0F 18 02 0A 00 05 FF 59 00 01 02';
