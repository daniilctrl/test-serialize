export type TestCase = {
  name: string;
  data: number[];
};

function seededRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 0x100000000;
  };
}

function randomArray(n: number, min: number, max: number, seed: number): number[] {
  const rng = seededRng(seed);
  const out: number[] = new Array(n);
  const range = max - min + 1;
  for (let i = 0; i < n; i++) {
    out[i] = min + Math.floor(rng() * range);
  }
  return out;
}

function range(start: number, end: number): number[] {
  const out: number[] = [];
  for (let v = start; v <= end; v++) out.push(v);
  return out;
}

function repeatEach(values: number[], times: number): number[] {
  const out: number[] = [];
  for (const v of values) {
    for (let i = 0; i < times; i++) out.push(v);
  }
  return out;
}

export const testCases: TestCase[] = [
  { name: 'минимальный (5 случайных)', data: randomArray(5, 1, 300, 1) },
  { name: 'минимальный (5 однозначных)', data: [1, 2, 3, 4, 5] },
  { name: 'случайные 10', data: randomArray(10, 1, 300, 2) },
  { name: 'случайные 50', data: randomArray(50, 1, 300, 3) },
  { name: 'случайные 100', data: randomArray(100, 1, 300, 4) },
  { name: 'случайные 500', data: randomArray(500, 1, 300, 5) },
  { name: 'случайные 1000', data: randomArray(1000, 1, 300, 6) },
  { name: 'все однозначные (1..9)', data: range(1, 9) },
  { name: 'случайные 100 однозначных', data: randomArray(100, 1, 9, 7) },
  { name: 'все двузначные (10..99)', data: range(10, 99) },
  { name: 'случайные 100 двузначных', data: randomArray(100, 10, 99, 8) },
  { name: 'все трёхзначные (100..300)', data: range(100, 300) },
  { name: 'случайные 100 трёхзначных', data: randomArray(100, 100, 300, 9) },
  { name: 'каждое число по 3 раза (900)', data: repeatEach(range(1, 300), 3) },
  { name: '1000 одинаковых (300)', data: new Array(1000).fill(300) },
  { name: 'все 300 уникальных', data: range(1, 300) },
];
