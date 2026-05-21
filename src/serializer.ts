export const MIN_VALUE = 1;
export const MAX_VALUE = 300;
export const MIN_COUNT = 5;
export const MAX_COUNT = 1000;

const ASCII_OFFSET = 33;
const BASE = 94n;

function binomial(n: bigint, k: bigint): bigint {
  if (k < 0n || k > n) return 0n;
  if (k === 0n || k === n) return 1n;
  const kk = k > n - k ? n - k : k;
  let result = 1n;
  for (let i = 1n; i <= kk; i++) {
    result = (result * (n - kk + i)) / i;
  }
  return result;
}

function encodeBase94(value: bigint, length: number): string {
  let v = value;
  const chars = new Array<string>(length);
  for (let i = 0; i < length; i++) {
    chars[i] = String.fromCharCode(ASCII_OFFSET + Number(v % BASE));
    v /= BASE;
  }
  return chars.join('');
}

function decodeBase94(s: string): bigint {
  let value = 0n;
  let mult = 1n;
  for (let i = 0; i < s.length; i++) {
    const code = s.charCodeAt(i) - ASCII_OFFSET;
    if (code < 0 || code >= 94) {
      throw new Error(`invalid char at position ${i}: code ${s.charCodeAt(i)}`);
    }
    value += BigInt(code) * mult;
    mult *= BASE;
  }
  return value;
}

function base94Length(maxExclusive: bigint): number {
  if (maxExclusive <= 1n) return 0;
  let length = 0;
  let capacity = 1n;
  while (capacity < maxExclusive) {
    capacity *= BASE;
    length++;
  }
  return length;
}

function payloadLength(n: number): number {
  return base94Length(binomial(BigInt(n + MAX_VALUE - 1), BigInt(MAX_VALUE - 1)));
}

function validate(numbers: number[]): void {
  if (numbers.length < MIN_COUNT || numbers.length > MAX_COUNT) {
    throw new Error(`count must be in [${MIN_COUNT}, ${MAX_COUNT}], got ${numbers.length}`);
  }
  for (const x of numbers) {
    if (!Number.isInteger(x) || x < MIN_VALUE || x > MAX_VALUE) {
      throw new Error(`value out of range [${MIN_VALUE}, ${MAX_VALUE}]: ${x}`);
    }
  }
}

// Bijection multiset-of-size-N over [1..M]  <->  index in [0, C(N+M-1, M-1)).
// Via stars-and-bars: cumulative sums of counters give strictly increasing
// positions s_1 < ... < s_{M-1} in [0, N+M-2], and the combinatorial number
// system encodes such sequences as index = Σ C(s_i, i).
function combinatorialIndex(counters: number[]): bigint {
  let index = 0n;
  let acc = 0;
  for (let i = 1; i <= MAX_VALUE - 1; i++) {
    acc += counters[i - 1];
    const s = acc + (i - 1);
    if (s >= i) index += binomial(BigInt(s), BigInt(i));
  }
  return index;
}

function decodeCombinatorial(index: bigint, n: number): number[] {
  const counters = new Array<number>(MAX_VALUE).fill(0);
  const positions = new Array<number>(MAX_VALUE - 1);
  let upper = n + MAX_VALUE - 2;
  let idx = index;
  // Inverse: greedily pick the largest pos with C(pos, k) <= idx, for k from M-1 down to 1.
  for (let k = MAX_VALUE - 1; k >= 1; k--) {
    let pos = upper;
    let b = binomial(BigInt(pos), BigInt(k));
    while (b > idx) {
      if (pos <= k) { b = 0n; pos = k - 1; break; }
      // Step down without recomputing from scratch: C(pos-1, k) = C(pos, k) * (pos - k) / pos.
      b = (b * BigInt(pos - k)) / BigInt(pos);
      pos -= 1;
    }
    positions[k - 1] = pos;
    idx -= b;
    upper = pos - 1;
  }
  counters[0] = positions[0];
  for (let i = 1; i < MAX_VALUE - 1; i++) {
    counters[i] = positions[i] - positions[i - 1] - 1;
  }
  counters[MAX_VALUE - 1] = n + (MAX_VALUE - 2) - positions[MAX_VALUE - 2];
  return counters;
}

function expandCounters(counters: number[]): number[] {
  const out: number[] = [];
  for (let v = 0; v < counters.length; v++) {
    for (let j = 0; j < counters[v]; j++) out.push(v + 1);
  }
  return out;
}

export function serialize(numbers: number[]): string {
  validate(numbers);
  const n = numbers.length;
  const counters = new Array<number>(MAX_VALUE).fill(0);
  for (const x of numbers) counters[x - 1]++;
  const index = combinatorialIndex(counters);
  return encodeBase94(BigInt(n), 2) + encodeBase94(index, payloadLength(n));
}

export function deserialize(s: string): number[] {
  const n = Number(decodeBase94(s.slice(0, 2)));
  const len = payloadLength(n);
  if (s.length !== 2 + len) {
    throw new Error(`unexpected length: ${s.length}, expected ${2 + len}`);
  }
  const index = len === 0 ? 0n : decodeBase94(s.slice(2));
  return expandCounters(decodeCombinatorial(index, n));
}

export function naiveSerialize(numbers: number[]): string {
  return numbers.join(',');
}
