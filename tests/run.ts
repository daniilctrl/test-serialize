import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { serialize, deserialize, naiveSerialize } from '../src/serializer.ts';
import { testCases, type TestCase } from './cases.ts';

type Result = {
  name: string;
  count: number;
  naiveLength: number;
  compactLength: number;
  ratio: number;
  meetsTarget: boolean;
  roundTripOk: boolean;
  preview: { naive: string; compact: string };
};

function sortedCopy(arr: number[]): number[] {
  return arr.slice().sort((a, b) => a - b);
}

function arraysEqualAsMultiset(a: number[], b: number[]): boolean {
  if (a.length !== b.length) return false;
  const sa = sortedCopy(a);
  const sb = sortedCopy(b);
  for (let i = 0; i < sa.length; i++) if (sa[i] !== sb[i]) return false;
  return true;
}

function trim(s: string, maxLen: number): string {
  return s.length <= maxLen ? s : s.slice(0, maxLen - 1) + '…';
}

function pad(s: string, width: number, align: 'left' | 'right' = 'left'): string {
  if (s.length >= width) return s;
  const fill = ' '.repeat(width - s.length);
  return align === 'left' ? s + fill : fill + s;
}

function runOne(tc: TestCase): Result {
  const naive = naiveSerialize(tc.data);
  const compact = serialize(tc.data);
  const decoded = deserialize(compact);
  const ok = arraysEqualAsMultiset(tc.data, decoded);
  const ratio = naive.length / compact.length;
  return {
    name: tc.name,
    count: tc.data.length,
    naiveLength: naive.length,
    compactLength: compact.length,
    ratio: Math.round(ratio * 1000) / 1000,
    meetsTarget: ratio >= 2,
    roundTripOk: ok,
    preview: {
      naive: trim(naive, 60),
      compact: trim(compact, 60),
    },
  };
}

function printTable(results: Result[]): void {
  const cols = [
    { h: '#', w: 3, align: 'right' as const },
    { h: 'Тест', w: 36, align: 'left' as const },
    { h: 'N', w: 5, align: 'right' as const },
    { h: 'Naive', w: 7, align: 'right' as const },
    { h: 'Compact', w: 8, align: 'right' as const },
    { h: 'Ratio', w: 8, align: 'right' as const },
    { h: '≥2x', w: 4, align: 'left' as const },
    { h: 'OK', w: 4, align: 'left' as const },
  ];
  const header = cols.map(c => pad(c.h, c.w, c.align)).join(' | ');
  console.log(header);
  console.log('-'.repeat(header.length));
  results.forEach((r, i) => {
    const row = [
      pad(String(i + 1), cols[0].w, cols[0].align),
      pad(trim(r.name, cols[1].w), cols[1].w, cols[1].align),
      pad(String(r.count), cols[2].w, cols[2].align),
      pad(String(r.naiveLength), cols[3].w, cols[3].align),
      pad(String(r.compactLength), cols[4].w, cols[4].align),
      pad(r.ratio.toFixed(3) + 'x', cols[5].w, cols[5].align),
      pad(r.meetsTarget ? 'да' : 'нет', cols[6].w, cols[6].align),
      pad(r.roundTripOk ? 'OK' : 'FAIL', cols[7].w, cols[7].align),
    ].join(' | ');
    console.log(row);
  });
}

function main(): void {
  const results = testCases.map(runOne);
  printTable(results);

  const failed = results.filter(r => !r.roundTripOk);
  const belowTarget = results.filter(r => !r.meetsTarget);

  console.log('\n--- Сводка ---');
  console.log(`Всего тестов: ${results.length}`);
  console.log(`Round-trip успешен: ${results.length - failed.length}/${results.length}`);
  console.log(`Достигнут коэффициент ≥ 2x: ${results.length - belowTarget.length}/${results.length}`);
  if (belowTarget.length > 0) {
    console.log('Не достигли 2x:');
    for (const r of belowTarget) {
      console.log(`  - ${r.name}: ratio = ${r.ratio}x (N=${r.count})`);
    }
  }
  if (failed.length > 0) {
    console.log('Round-trip FAIL:');
    for (const r of failed) {
      console.log(`  - ${r.name}`);
    }
    process.exitCode = 1;
  }

  const thisFile = fileURLToPath(import.meta.url);
  const outPath = join(dirname(thisFile), '..', 'results.json');
  const payload = {
    generatedAt: new Date().toISOString(),
    summary: {
      total: results.length,
      roundTripPass: results.length - failed.length,
      ratioAtLeast2x: results.length - belowTarget.length,
    },
    results,
  };
  writeFileSync(outPath, JSON.stringify(payload, null, 2), 'utf8');
  console.log(`\nРезультаты сохранены: ${outPath}`);
}

main();
