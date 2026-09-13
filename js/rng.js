/**
 * Documented random sampling for Probability Detective.
 * Learner-facing runs use crypto.getRandomValues when available,
 * falling back to Math.random. Tests inject a seeded Mulberry32 RNG.
 */
(function (global) {
  'use strict';

  function mulberry32(seed) {
    let t = seed >>> 0;
    return function () {
      t = (t + 0x6d2b79f5) >>> 0;
      let r = Math.imul(t ^ (t >>> 15), 1 | t);
      r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
      return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
    };
  }

  function cryptoRandom() {
    if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
      const buf = new Uint32Array(1);
      crypto.getRandomValues(buf);
      return buf[0] / 4294967296;
    }
    return Math.random();
  }

  let active = cryptoRandom;

  const RNG = {
    /** Uniform [0, 1). */
    random() {
      return active();
    },
    /** Bernoulli trial with success probability p in [0, 1]. */
    bernoulli(p) {
      if (p <= 0) return false;
      if (p >= 1) return true;
      return active() < p;
    },
    /** Integer in [1, sides] inclusive. */
    die(sides) {
      const n = Math.max(1, Math.floor(sides));
      return 1 + Math.floor(active() * n);
    },
    /** Inject a seeded generator for reproducible tests. */
    useSeed(seed) {
      active = mulberry32(seed >>> 0);
    },
    /** Restore browser randomness. */
    useCrypto() {
      active = cryptoRandom;
    },
    /** Inject an arbitrary next() function (tests). */
    useFn(fn) {
      active = fn;
    },
    mulberry32
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = RNG;
  } else {
    global.ProbRNG = RNG;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this);
