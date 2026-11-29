/**
 * Domain model: theoretical vs experimental probability,
 * coin/dice simulation, and fair-game expected value.
 */
(function (global) {
  'use strict';

  const RNG = (typeof module !== 'undefined' && module.exports)
    ? require('./rng.js')
    : global.ProbRNG;

  function clamp01(p) {
    if (typeof p !== 'number' || Number.isNaN(p)) return 0.5;
    return Math.min(1, Math.max(0, p));
  }

  /** Run n coin flips with P(heads)=p. Returns counts and proportions. */
  function runCoinTrials(n, p, rng) {
    const random = rng || RNG;
    const trials = Math.max(0, Math.floor(n));
    const prob = clamp01(p);
    let heads = 0;
    for (let i = 0; i < trials; i++) {
      if (random.bernoulli(prob)) heads++;
    }
    const tails = trials - heads;
    return {
      trials,
      heads,
      tails,
      proportionHeads: trials === 0 ? 0 : heads / trials,
      proportionTails: trials === 0 ? 0 : tails / trials,
      theoreticalHeads: prob,
      theoreticalTails: 1 - prob
    };
  }

  /** Simulate n rolls of a fair s-sided die. */
  function runDieTrials(n, sides, rng) {
    const random = rng || RNG;
    const trials = Math.max(0, Math.floor(n));
    const s = Math.max(1, Math.floor(sides));
    const counts = Array(s + 1).fill(0); // 1..s used
    for (let i = 0; i < trials; i++) {
      const face = random.die(s);
      counts[face]++;
    }
    const proportions = counts.map((c, i) => (i === 0 || trials === 0 ? 0 : c / trials));
    return {
      trials,
      sides: s,
      counts,
      proportions,
      theoretical: 1 / s
    };
  }

  /** Simulate n rolls of two fair dice; track faces and sums. */
  function runTwoDiceTrials(n, sides, rng) {
    const random = rng || RNG;
    const trials = Math.max(0, Math.floor(n));
    const s = Math.max(1, Math.floor(sides));
    const faceCounts = Array(s + 1).fill(0);
    const sumCounts = {};
    const minSum = 2;
    const maxSum = 2 * s;
    for (let sum = minSum; sum <= maxSum; sum++) sumCounts[sum] = 0;

    for (let i = 0; i < trials; i++) {
      const a = random.die(s);
      const b = random.die(s);
      faceCounts[a]++;
      faceCounts[b]++;
      sumCounts[a + b]++;
    }

    const theoreticalSums = {};
    const totalOutcomes = s * s;
    for (let sum = minSum; sum <= maxSum; sum++) {
      let ways = 0;
      for (let a = 1; a <= s; a++) {
        const b = sum - a;
        if (b >= 1 && b <= s) ways++;
      }
      theoreticalSums[sum] = ways / totalOutcomes;
    }

    const sumProportions = {};
    for (let sum = minSum; sum <= maxSum; sum++) {
      sumProportions[sum] = trials === 0 ? 0 : sumCounts[sum] / trials;
    }

    return {
      trials,
      sides: s,
      faceCounts,
      sumCounts,
      sumProportions,
      theoreticalSums,
      totalFaceRolls: trials * 2
    };
  }

  /**
   * Fair-game expected value for a two-player points game.
   * outcomes: array of { label, probability, pointsA, pointsB }
   * Expected advantage of A over B = E[pointsA] - E[pointsB]
   */
  function analyzeGame(outcomes) {
    let sumP = 0;
    let eA = 0;
    let eB = 0;
    const rows = outcomes.map((o) => {
      const p = Number(o.probability);
      const a = o.pointsA == null ? 0 : Number(o.pointsA);
      const b = o.pointsB == null ? 0 : Number(o.pointsB);
      sumP += p;
      eA += p * a;
      eB += p * b;
      return { label: o.label, probability: p, pointsA: a, pointsB: b, contribA: p * a, contribB: p * b };
    });
    const advantageA = eA - eB;
    const numericRules = rows.length > 0 && rows.every(r =>
      Number.isFinite(r.probability) && r.probability >= 0 && r.probability <= 1 &&
      Number.isFinite(r.pointsA) && Number.isFinite(r.pointsB)) &&
      Number.isFinite(eA) && Number.isFinite(eB) && Number.isFinite(advantageA);
    const valid = numericRules && Math.abs(sumP - 1) < 1e-9;
    const fair = valid && Math.abs(advantageA) < 1e-9;
    return {
      rows,
      sumProbability: sumP,
      expectedA: eA,
      expectedB: eB,
      advantageA,
      valid,
      fair,
      explanation: numericRules ? explainFairness(eA, eB, advantageA, sumP)
        : 'Enter at least one outcome with finite probabilities from 0 to 1 and finite point values.'
    };
  }

  function explainFairness(eA, eB, adv, sumP) {
    const parts = [];
    if (!Number.isFinite(sumP) || Math.abs(sumP - 1) >= 1e-9) {
      parts.push(`Probabilities sum to ${sumP.toFixed(3)}, not 1. Adjust so every outcome is covered exactly once.`);
      parts.push('A valid probability model is required before assessing fairness.');
      return parts.join(' ');
    }
    parts.push(`Expected points for A: ${eA.toFixed(3)}. Expected points for B: ${eB.toFixed(3)}.`);
    if (Math.abs(adv) < 1e-9) {
      parts.push('Advantage is ~0, so with these rules the game is fair in expectation.');
    } else if (adv > 0) {
      parts.push(`A has an expected advantage of ${adv.toFixed(3)} points per round.`);
    } else {
      parts.push(`B has an expected advantage of ${(-adv).toFixed(3)} points per round.`);
    }
    return parts.join(' ');
  }

  /** Simulate a game for n rounds given outcome list (roulette-style pick). */
  function simulateGame(outcomes, n, rng) {
    if (!Number.isFinite(Number(n))) throw new RangeError('The number of rounds must be finite.');
    const random = rng || RNG;
    const trials = Math.max(0, Math.floor(n));
    const analysis = analyzeGame(outcomes);
    if (!analysis.valid) throw new RangeError(analysis.explanation);
    const cdf = [];
    let acc = 0;
    for (const r of analysis.rows) {
      acc += r.probability;
      cdf.push(acc);
    }
    let scoreA = 0;
    let scoreB = 0;
    const picked = analysis.rows.map(() => 0);

    for (let i = 0; i < trials; i++) {
      const u = random.random() * (acc || 1);
      let idx = analysis.rows.length - 1;
      for (let j = 0; j < cdf.length; j++) {
        if (u < cdf[j]) { idx = j; break; }
      }
      picked[idx]++;
      scoreA += analysis.rows[idx].pointsA;
      scoreB += analysis.rows[idx].pointsB;
    }

    return {
      trials,
      scoreA,
      scoreB,
      picked,
      analysis,
      observedAdvantageA: trials === 0 ? 0 : (scoreA - scoreB) / trials
    };
  }

  /** Built-in challenge game: spinner with unequal rewards. */
  function challengeGameDefinition() {
    // Fair 4-sector spinner: Red, Blue, Green, Yellow each 1/4.
    // Points: A gets 3 on Red, B gets 3 on Blue, A gets 1 on Green, B gets 1 on Yellow.
    // E[A]=0.25*3+0.25*1=1, E[B]=0.25*3+0.25*1=1 → fair.
    return {
      name: 'Four-Colour Spinner Challenge',
      rulesText:
        'A fair spinner has four equal colours (each probability 1/4). ' +
        'If Red, A scores 3 points. If Blue, B scores 3 points. ' +
        'If Green, A scores 1 point. If Yellow, B scores 1 point. ' +
        'Is this fair? Compute E[A] and E[B].',
      outcomes: [
        { label: 'Red', probability: 0.25, pointsA: 3, pointsB: 0 },
        { label: 'Blue', probability: 0.25, pointsA: 0, pointsB: 3 },
        { label: 'Green', probability: 0.25, pointsA: 1, pointsB: 0 },
        { label: 'Yellow', probability: 0.25, pointsA: 0, pointsB: 1 }
      ],
      correctFair: true,
      theoreticalAdvantage: 0
    };
  }

  const API = {
    clamp01,
    runCoinTrials,
    runDieTrials,
    runTwoDiceTrials,
    analyzeGame,
    simulateGame,
    challengeGameDefinition,
    explainFairness
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = API;
  } else {
    global.ProbModel = API;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this);
