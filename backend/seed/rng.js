// Deterministic PRNG (Mulberry32) so every generated test suite is 100% reproducible
function makeRng(seed = 20261128) {
  let s = seed >>> 0;
  return {
    next() {
      s += 0x6d2b79f5;
      let t = Math.imul(s ^ (s >>> 15), 1 | s);
      t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    },
    int(min, max) {
      return Math.floor(this.next() * (max - min + 1)) + min;
    },
    choice(arr) {
      return arr[this.int(0, arr.length - 1)];
    },
    shuffle(arr) {
      const a = [...arr];
      for (let i = a.length - 1; i > 0; i--) {
        const j = this.int(0, i);
        [a[i], a[j]] = [a[j], a[i]];
      }
      return a;
    },
    str(len, alphabet = 'abcdefghijklmnopqrstuvwxyz') {
      let out = '';
      for (let i = 0; i < len; i++) out += alphabet[this.int(0, alphabet.length - 1)];
      return out;
    },
  };
}

const MOD = 1000000007n;

function modPow(base, exp, mod = MOD) {
  let b = BigInt(base) % BigInt(mod);
  let e = BigInt(exp);
  let m = BigInt(mod);
  if (b < 0n) b += m;
  let res = 1n;
  while (e > 0n) {
    if (e & 1n) res = (res * b) % m;
    b = (b * b) % m;
    e >>= 1n;
  }
  return res;
}

function gcdBig(a, b) {
  a = a < 0n ? -a : a;
  b = b < 0n ? -b : b;
  while (b !== 0n) {
    const t = a % b;
    a = b;
    b = t;
  }
  return a;
}

module.exports = {
  makeRng,
  MOD,
  modPow,
  gcdBig,
};
