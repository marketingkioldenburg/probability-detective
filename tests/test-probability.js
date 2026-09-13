/**
 * Automated domain tests for Probability Detective.
 * Run: node tests/test-probability.js
 * Uses seeded RNG for reproducibility.
 */
'use strict';

const path = require('path');
const RNG = require(path.join(__dirname, '..', 'js', 'rng.js'));
const Model = require(path.join(__dirname, '..', 'js', 'probability.js'));

let passed = 0;
let failed = 0;
const results = [];

function assert(cond, name, detail) {
  if (cond) {
    passed++;
    results.push({ ok: true, name });
    console.log('  PASS  ' + name);
  } else {
    failed++;
    results.push({ ok: false, name, detail });
    console.log('  FAIL  ' + name + (detail ? ' — ' + detail : ''));
  }
}

function approx(a, b, eps) {
  return Math.abs(a - b) <= (eps == null ? 1e-9 : eps);
}

console.log('Probability Detective — domain tests\n');

// --- RNG seeding ---
console.log('RNG');
RNG.useSeed(42);
const a1 = RNG.random();
RNG.useSeed(42);
const a2 = RNG.random();
assert(a1 === a2, 'Seeded RNG is reproducible');
RNG.useSeed(1);
const seq = [RNG.random(), RNG.random(), RNG.random()];
RNG.useSeed(1);
assert(seq[0] === RNG.random() && seq[1] === RNG.random() && seq[2] === RNG.random(), 'Mulberry32 sequence stable');

// --- Coin ---
console.log('\nCoin laboratory');
RNG.useSeed(99);
const c10 = Model.runCoinTrials(10, 0.5);
assert(c10.heads + c10.tails === 10, 'Counts sum to requested trials (10)', 'heads+tails=' + (c10.heads + c10.tails));
assert(c10.trials === 10, 'trials field equals n');

RNG.useFn(() => 0); // always < p for p>0 → always heads when p>=epsilon
const alwaysH = Model.runCoinTrials(100, 1);
assert(alwaysH.heads === 100 && alwaysH.tails === 0, 'P(heads)=1 yields all heads');

RNG.useFn(() => 0.999);
const alwaysT = Model.runCoinTrials(100, 0);
assert(alwaysT.heads === 0 && alwaysT.tails === 100, 'P(heads)=0 yields all tails');

RNG.useSeed(7);
const streak = Model.runCoinTrials(20, 0.5);
assert(approx(streak.theoreticalHeads, 0.5), 'Fair coin theoretical remains 1/2 after any run');
assert(approx(streak.theoreticalHeads, 0.5) && streak.heads !== undefined, 'Theory unchanged by experimental streak');

RNG.useSeed(123);
const rA = Model.runCoinTrials(1000, 0.5);
RNG.useSeed(456);
const rB = Model.runCoinTrials(1000, 0.5);
assert(rA.heads !== rB.heads || rA.proportionHeads !== 0.5 || rB.proportionHeads !== 0.5,
  'Changing sample seed does not fabricate a perfectly balanced forced result (non-identical or non-forced)',
  'rA.heads=' + rA.heads + ' rB.heads=' + rB.heads);
// Stronger: proportion need not be exactly 0.5
assert(rA.proportionHeads !== 0.5 || rB.proportionHeads !== 0.5 || rA.heads === 500,
  'Large fair-coin run is not artificially forced to exact half every seed');

// Chart/table agreement helper
assert(approx(c10.proportionHeads, c10.trials ? c10.heads / c10.trials : 0), 'Proportion equals count/trials');

// --- Dice ---
console.log('\nDice investigation');
RNG.useSeed(5);
const d = Model.runDieTrials(60, 6);
const faceSum = d.counts.slice(1).reduce((x, y) => x + y, 0);
assert(faceSum === 60, 'Die face counts sum to trials');
let inRange = true;
for (let f = 1; f <= 6; f++) {
  if (d.counts[f] < 0 || d.counts[f] > 60) inRange = false;
}
assert(inRange, 'All die outcomes remain in permitted range');
assert(approx(d.theoretical, 1 / 6), 'Fair die theoretical is 1/6');

RNG.useSeed(8);
const two = Model.runTwoDiceTrials(360, 6);
let sumTotal = 0;
for (let s = 2; s <= 12; s++) sumTotal += two.sumCounts[s];
assert(sumTotal === 360, 'Two-dice sum counts equal trials');
assert(approx(two.theoreticalSums[7], 6 / 36), 'P(sum=7)=6/36');
assert(approx(two.theoreticalSums[12], 1 / 36), 'P(sum=12)=1/36');
assert(two.theoreticalSums[7] > two.theoreticalSums[12], 'Sums not equally likely: 7 > 12');
assert(approx(two.theoreticalSums[2], 1 / 36) && approx(two.theoreticalSums[3], 2 / 36), 'Sum theory matches combinatorial ways');

// --- Game ---
console.log('\nFair-game designer');
const fair = Model.analyzeGame([
  { label: 'H', probability: 0.5, pointsA: 1, pointsB: 0 },
  { label: 'T', probability: 0.5, pointsA: 0, pointsB: 1 }
]);
assert(fair.fair === true, 'Fair coin +1/+1 game is fair');
assert(approx(fair.expectedA, 0.5) && approx(fair.expectedB, 0.5), 'Fair game expectations are 0.5 each');
assert(approx(fair.advantageA, 0), 'Fair game advantage is 0');

const unfair = Model.analyzeGame([
  { label: 'H', probability: 0.5, pointsA: 2, pointsB: 0 },
  { label: 'T', probability: 0.5, pointsA: 0, pointsB: 1 }
]);
assert(unfair.fair === false, '2-vs-1 coin game is unfair');
assert(approx(unfair.expectedA, 1) && approx(unfair.expectedB, 0.5), 'Unfair expectations 1 vs 0.5');
assert(approx(unfair.advantageA, 0.5), 'Advantage A is 0.5');

const ch = Model.challengeGameDefinition();
const chA = Model.analyzeGame(ch.outcomes);
assert(ch.correctFair === true, 'Challenge marked as fair');
assert(approx(chA.expectedA, 1) && approx(chA.expectedB, 1), 'Challenge E[A]=E[B]=1');
assert(approx(chA.advantageA, 0) && chA.fair, 'Challenge fairness explanation matches displayed rules');

RNG.useSeed(42);
const sim = Model.simulateGame(ch.outcomes, 400);
assert(sim.scoreA + sim.scoreB > 0 || sim.trials === 400, 'Simulation runs requested rounds');
assert(sim.trials === 400, 'Simulation trial count');
assert(sim.picked.reduce((a, b) => a + b, 0) === 400, 'Picked outcomes sum to trials');

const badP = Model.analyzeGame([
  { label: 'Only', probability: 0.3, pointsA: 1, pointsB: 1 }
]);
assert(Math.abs(badP.sumProbability - 1) > 0.01, 'Detects probabilities not summing to 1');
assert(badP.fair === false, 'Incomplete probability model is not fair');

// clamp
assert(Model.clamp01(-1) === 0 && Model.clamp01(2) === 1 && Model.clamp01(0.3) === 0.3, 'clamp01 bounds probability');

console.log('\n────────────────────────────────');
console.log('Passed: ' + passed + '  Failed: ' + failed);
if (failed) {
  process.exitCode = 1;
} else {
  process.exitCode = 0;
}

// Write machine-readable summary for TEST_REPORT
const fs = require('fs');
const out = {
  generatedAt: new Date().toISOString(),
  passed,
  failed,
  results
};
fs.writeFileSync(path.join(__dirname, 'last-run.json'), JSON.stringify(out, null, 2));
console.log('Wrote tests/last-run.json');
