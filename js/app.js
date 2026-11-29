/**
 * Probability Detective — UI state, feedback, hints, reset, local persistence.
 */
(function () {
  'use strict';

  const Model = window.ProbModel;
  const RNG = window.ProbRNG;
  const STORAGE_KEY = 'probability-detective-v1';

  const state = {
    panel: 'welcome',
    completed: { coin: false, dice: false, game: false },
    coin: {
      predicted: null,
      skippedPredict: false,
      last: null,
      compare: null,
      p: 0.5
    },
    dice: {
      pred: null,
      last: null,
      mode: 'sums'
    },
    game: {
      outcomes: [],
      lastAnalysis: null,
      lastSim: null,
      challengeAnswered: false,
      challengeCorrect: false
    }
  };

  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));

  function pct(x) {
    return (100 * x).toFixed(1) + '%';
  }

  function fmt(x, d) {
    return Number(x).toFixed(d == null ? 3 : d);
  }

  function save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        completed: state.completed,
        panel: state.panel,
        coinP: state.coin.p,
        outcomes: state.game.outcomes,
        challengeCorrect: state.game.challengeCorrect
      }));
    } catch (_) { /* private mode */ }
  }

  function load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const data = JSON.parse(raw);
      if (data.completed) state.completed = Object.assign(state.completed, data.completed);
      if (typeof data.coinP === 'number') state.coin.p = data.coinP;
      if (Array.isArray(data.outcomes) && data.outcomes.length) state.game.outcomes = data.outcomes;
      if (data.challengeCorrect) {
        state.game.challengeCorrect = true;
        state.game.challengeAnswered = true;
      }
      if (data.panel && typeof data.panel === 'string') state.panel = data.panel;
    } catch (_) { /* ignore */ }
  }

  function clearStorage() {
    try { localStorage.removeItem(STORAGE_KEY); } catch (_) {}
  }

  function showFeedback(el, html, kind) {
    el.hidden = false;
    el.className = 'feedback' + (kind ? ' ' + kind : '');
    el.innerHTML = html;
  }

  function updateProgress() {
    const n = ['coin', 'dice', 'game'].filter((k) => state.completed[k]).length;
    const fill = $('#progressFill');
    const bar = $('#progressBar');
    const label = $('#progressLabel');
    fill.style.width = (n / 3 * 100) + '%';
    bar.setAttribute('aria-valuenow', String(n));
    label.textContent = n + ' of 3 activities complete';
    $('#st-welcome').textContent = 'Briefing';
    $('#st-coin').textContent = state.completed.coin ? 'Complete' : (state.coin.last || state.coin.compare ? 'In progress' : 'Not started');
    $('#st-dice').textContent = state.completed.dice ? 'Complete' : (state.dice.last ? 'In progress' : 'Not started');
    $('#st-game').textContent = state.completed.game ? 'Complete' : (state.game.lastAnalysis || state.game.lastSim || state.game.challengeAnswered ? 'In progress' : 'Not started');
    $('#st-summary').textContent = n === 3 ? 'Ready' : 'Complete labs first';
    save();
  }

  function showPanel(id) {
    state.panel = id;
    $$('.panel').forEach((p) => {
      const on = p.id === 'panel-' + id;
      p.classList.toggle('active', on);
      p.hidden = !on;
    });
    $$('.nav-btn').forEach((btn) => {
      btn.setAttribute('aria-current', btn.dataset.panel === id ? 'page' : 'false');
    });
    if (id === 'summary') renderSummary();
    save();
    const heading = $('#panel-' + id + ' h2');
    if (heading) heading.focus({ preventScroll: false });
  }

  /* ---------- Charts ---------- */
  function renderBarChart(container, rows) {
    // rows: [{label, value, theory, display}]
    const max = Math.max(0.0001, ...rows.map((r) => Math.max(r.value, r.theory || 0)));
    container.innerHTML = '';
    const chart = document.createElement('div');
    chart.className = 'bar-chart';
    chart.setAttribute('role', 'img');
    chart.setAttribute('aria-label', 'Bar chart of experimental proportions with theoretical markers');
    rows.forEach((r) => {
      const row = document.createElement('div');
      row.className = 'bar-row';
      const lab = document.createElement('div');
      lab.className = 'bar-label';
      lab.textContent = r.label;
      const track = document.createElement('div');
      track.className = 'bar-track';
      const fill = document.createElement('div');
      fill.className = 'bar-fill';
      fill.style.width = (100 * r.value / max) + '%';
      track.appendChild(fill);
      if (r.theory != null) {
        const th = document.createElement('div');
        th.className = 'bar-theory';
        th.style.left = (100 * r.theory / max) + '%';
        th.title = 'Theoretical ' + pct(r.theory);
        track.appendChild(th);
      }
      const val = document.createElement('div');
      val.className = 'bar-value';
      val.textContent = r.display != null ? r.display : pct(r.value);
      row.appendChild(lab);
      row.appendChild(track);
      row.appendChild(val);
      chart.appendChild(row);
    });
    container.appendChild(chart);
  }

  /* ---------- Coin ---------- */
  function updateBiasLabel() {
    const v = Number($('#coinBias').value);
    state.coin.p = v / 100;
    const label = $('#coinBiasLabel');
    const slider = $('#coinBias');
    slider.setAttribute('aria-valuetext', v + ' percent');
    if (v === 0) label.textContent = 'Biased coin (labelled): 0% heads — always tails';
    else if (v === 100) label.textContent = 'Biased coin (labelled): 100% heads — always heads';
    else if (v === 50) label.textContent = 'Fair coin: 50% heads (labelled)';
    else label.textContent = 'Biased coin (labelled): ' + v + '% heads';
  }

  function runCoin(n) {
    const p = state.coin.p;
    const result = Model.runCoinTrials(n, p, RNG);
    state.coin.last = result;
    // Acceptance: counts sum to trials
    if (result.heads + result.tails !== result.trials) {
      showFeedback($('#coinFeedback'), 'Internal error: counts do not sum to trials.', 'err');
      return result;
    }
    $('#coinStats').innerHTML =
      '<span class="pill">Trials: ' + result.trials + '</span>' +
      '<span class="pill">Heads: ' + result.heads + '</span>' +
      '<span class="pill">Tails: ' + result.tails + '</span>' +
      '<span class="pill">Prop heads: ' + pct(result.proportionHeads) + '</span>';

    renderBarChart($('#coinChart'), [
      { label: 'H', value: result.proportionHeads, theory: result.theoreticalHeads },
      { label: 'T', value: result.proportionTails, theory: result.theoreticalTails }
    ]);

    const tb = $('#coinTable tbody');
    tb.innerHTML =
      '<tr><td>Heads</td><td>' + result.heads + '</td><td>' + pct(result.proportionHeads) + '</td><td>' + pct(result.theoreticalHeads) + '</td></tr>' +
      '<tr><td>Tails</td><td>' + result.tails + '</td><td>' + pct(result.proportionTails) + '</td><td>' + pct(result.theoreticalTails) + '</td></tr>';

    let msg = 'Experimental heads ' + pct(result.proportionHeads) + ' vs theoretical ' + pct(result.theoreticalHeads) + '. ';
    if (p === 0) msg += 'With P(heads)=0, every flip must be tails — and they were.';
    else if (p === 1) msg += 'With P(heads)=1, every flip must be heads — and they were.';
    else if (result.trials <= 10) msg += 'With only ' + result.trials + ' trials, big swings from theory are normal.';
    else msg += 'A larger sample often lands nearer theory, but one run never <em>guarantees</em> an exact match. A fair coin stays ½ in theory even after a streak of heads.';

    if (state.coin.predicted != null && n === 10 && Math.abs(p - 0.5) < 1e-9) {
      msg += ' Your prediction was ' + state.coin.predicted + ' heads out of 10; this run got ' + result.heads + '.';
    }
    showFeedback($('#coinFeedback'), msg, 'ok');
    return result;
  }

  function compareSampleSizes() {
    const p = state.coin.p;
    const sizes = [10, 100, 1000];
    const rows = sizes.map((n) => {
      const r = Model.runCoinTrials(n, p, RNG);
      return {
        trials: n,
        heads: r.heads,
        prop: r.proportionHeads,
        err: Math.abs(r.proportionHeads - p)
      };
    });
    state.coin.compare = rows;
    const card = $('#coinCompareCard');
    card.hidden = false;
    const tb = $('#coinCompareTable tbody');
    tb.innerHTML = rows.map((r) =>
      '<tr><td>' + r.trials + '</td><td>' + r.heads + '</td><td>' + pct(r.prop) + '</td><td>' + pct(r.err) + '</td></tr>'
    ).join('');
    showFeedback($('#coinFeedback'),
      'Compared three sample sizes on the same labelled coin (P(heads)=' + pct(p) +
      '). Look at |error|: bigger n often shrinks it, but not in a guaranteed, always-improving way.',
      'ok');
  }

  /* ---------- Dice ---------- */
  function runDice() {
    const n = Number($('#diceTrials').value);
    const mode = $('#diceMode').value;
    state.dice.mode = mode;
    let rows;
    if (mode === 'faces') {
      const r = Model.runDieTrials(n, 6, RNG);
      state.dice.last = r;
      for (let f = 1; f <= 6; f++) {
        if (r.counts[f] < 0 || r.counts[f] > r.trials) {
          showFeedback($('#diceFeedback'), 'Face counts out of range.', 'err');
          return;
        }
      }
      const sum = r.counts.slice(1).reduce((a, b) => a + b, 0);
      if (sum !== r.trials) {
        showFeedback($('#diceFeedback'), 'Face counts do not sum to trials.', 'err');
        return;
      }
      rows = [];
      for (let f = 1; f <= 6; f++) {
        rows.push({ label: String(f), value: r.proportions[f], theory: r.theoretical, count: r.counts[f] });
      }
      showFeedback($('#diceFeedback'),
        'Each face has theoretical chance 1/6 ≈ 16.7%. Your experimental proportions will bounce around that — especially with fewer trials.',
        'ok');
    } else {
      const r = Model.runTwoDiceTrials(n, 6, RNG);
      state.dice.last = r;
      let total = 0;
      for (let s = 2; s <= 12; s++) total += r.sumCounts[s];
      if (total !== r.trials) {
        showFeedback($('#diceFeedback'), 'Sum counts do not equal trials.', 'err');
        return;
      }
      rows = [];
      for (let s = 2; s <= 12; s++) {
        rows.push({
          label: String(s),
          value: r.sumProportions[s],
          theory: r.theoreticalSums[s],
          count: r.sumCounts[s]
        });
      }
      showFeedback($('#diceFeedback'),
        'Sums are not equally likely. Peak near 7 (6/36 ways); extremes 2 and 12 have only 1 way each. Chart bars (pink) vs blue theory markers should tell the same story as the table.',
        'ok');
    }

    renderBarChart($('#diceChart'), rows.map((r) => ({
      label: r.label,
      value: r.value,
      theory: r.theory
    })));
    const tb = $('#diceTable tbody');
    tb.innerHTML = rows.map((r) =>
      '<tr><td>' + r.label + '</td><td>' + r.count + '</td><td>' + pct(r.value) + '</td><td>' + pct(r.theory) + '</td></tr>'
    ).join('');
  }

  /* ---------- Game ---------- */
  function defaultFairOutcomes() {
    return [
      { label: 'Heads', probability: 0.5, pointsA: 1, pointsB: 0 },
      { label: 'Tails', probability: 0.5, pointsA: 0, pointsB: 1 }
    ];
  }

  function defaultUnfairOutcomes() {
    return [
      { label: 'Heads', probability: 0.5, pointsA: 2, pointsB: 0 },
      { label: 'Tails', probability: 0.5, pointsA: 0, pointsB: 1 }
    ];
  }

  function readOutcomesFromDom() {
    const rows = $$('#outcomeEditor .outcome-row');
    return rows.map((row) => ({
      label: $('.o-label', row).value.trim() || 'Outcome',
      probability: Number($('.o-p', row).value),
      pointsA: Number($('.o-a', row).value),
      pointsB: Number($('.o-b', row).value)
    }));
  }

  function renderOutcomeEditor(outcomes) {
    state.game.outcomes = outcomes;
    const ed = $('#outcomeEditor');
    ed.innerHTML = '';
    outcomes.forEach((o, idx) => {
      const row = document.createElement('div');
      row.className = 'outcome-row';
      row.innerHTML =
        '<div class="field"><label>Label</label><input class="o-label" type="text" value="' + escapeAttr(o.label) + '"></div>' +
        '<div class="field"><label>Probability</label><input class="o-p" type="number" min="0" max="1" step="0.01" value="' + o.probability + '"></div>' +
        '<div class="field"><label>Points A</label><input class="o-a" type="number" step="1" value="' + o.pointsA + '"></div>' +
        '<div class="field"><label>Points B</label><input class="o-b" type="number" step="1" value="' + o.pointsB + '"></div>' +
        '<button type="button" class="secondary o-del" data-idx="' + idx + '" aria-label="Remove outcome">Remove</button>';
      ed.appendChild(row);
    });
    $$('.o-del', ed).forEach((btn) => {
      btn.addEventListener('click', () => {
        const list = readOutcomesFromDom();
        list.splice(Number(btn.dataset.idx), 1);
        if (!list.length) list.push({ label: 'Outcome', probability: 1, pointsA: 0, pointsB: 0 });
        renderOutcomeEditor(list);
      });
    });
  }

  function escapeAttr(s) {
    return String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  function analyzeGameUI() {
    const outcomes = readOutcomesFromDom();
    state.game.outcomes = outcomes;
    const a = Model.analyzeGame(outcomes);
    state.game.lastAnalysis = a;
    if (!a.valid) state.game.lastSim = null;
    $('#gameStats').innerHTML =
      '<span class="pill">ΣP: ' + fmt(a.sumProbability) + '</span>' +
      '<span class="pill">E[A]: ' + fmt(a.expectedA) + '</span>' +
      '<span class="pill">E[B]: ' + fmt(a.expectedB) + '</span>' +
      '<span class="pill">Advantage A: ' + fmt(a.advantageA) + '</span>' +
      '<span class="pill">' + (!a.valid ? 'Invalid rules' : a.fair ? 'Fair' : 'Not fair') + '</span>';
    const tb = $('#gameTable tbody');
    tb.innerHTML = a.rows.map((r) =>
      '<tr><td>' + escapeAttr(r.label) + '</td><td>' + fmt(r.probability) + '</td><td>' + r.pointsA + '</td><td>' + r.pointsB +
      '</td><td>' + fmt(r.contribA) + '</td><td>' + fmt(r.contribB) + '</td></tr>'
    ).join('');
    showFeedback($('#gameFeedback'), a.explanation + ' Exact rule: advantage = E[A]−E[B] with the probabilities and points shown in the table.', a.fair ? 'ok' : 'warn');
    return a;
  }

  function simulateGameUI() {
    const analysis = analyzeGameUI();
    if (!analysis.valid) return;
    const outcomes = readOutcomesFromDom();
    const n = Number($('#gameSims').value);
    if (!Number.isFinite(n)) {
      showFeedback($('#gameFeedback'), 'Choose a finite number of rounds.', 'warn');
      return;
    }
    const sim = Model.simulateGame(outcomes, n, RNG);
    state.game.lastSim = sim;
    analyzeGameUI();
    showFeedback($('#gameFeedback'),
      'After ' + n + ' rounds: A scored ' + sim.scoreA + ', B scored ' + sim.scoreB +
      '. Observed advantage per round ≈ ' + fmt(sim.observedAdvantageA) +
      '. Compare with theoretical advantage ' + fmt(sim.analysis.advantageA) +
      '. Small samples can favour either side even when the design is fair.',
      'ok');
  }

  function setupChallenge() {
    const ch = Model.challengeGameDefinition();
    $('#challengeRules').textContent = ch.rulesText;
  }

  function checkChallenge() {
    const pressed = $$('[data-challenge][aria-pressed="true"]')[0];
    if (!pressed) {
      showFeedback($('#challengeFeedback'), 'Select whether you think the spinner is fair, then check.', 'warn');
      return;
    }
    const ch = Model.challengeGameDefinition();
    const analysis = Model.analyzeGame(ch.outcomes);
    const sayFair = pressed.dataset.challenge === 'fair';
    const correct = sayFair === ch.correctFair;
    state.game.challengeAnswered = true;
    state.game.challengeCorrect = correct;
    let html = '<p><strong>Published arithmetic:</strong> ';
    html += 'E[A] = 0.25×3 + 0.25×1 = ' + fmt(analysis.expectedA) + '. ';
    html += 'E[B] = 0.25×3 + 0.25×1 = ' + fmt(analysis.expectedB) + '. ';
    html += 'Advantage = ' + fmt(analysis.advantageA) + '.</p>';
    if (correct) {
      html += '<p>Yes — the spinner is fair in expectation. Great detective work.</p>';
      showFeedback($('#challengeFeedback'), html, 'ok');
    } else {
      html += '<p>Not quite. The expectations match, so the game is fair even though Red pays more than Green — Blue balances Red and Yellow balances Green.</p>';
      showFeedback($('#challengeFeedback'), html, 'err');
    }
    save();
  }

  /* ---------- Summary ---------- */
  function renderSummary() {
    const n = ['coin', 'dice', 'game'].filter((k) => state.completed[k]).length;
    const box = $('#summaryBody');
    if (n < 3) {
      box.innerHTML = '<p>Finish all three activities to unlock the full debrief. Progress: ' + n + '/3.</p>';
      return;
    }
    box.innerHTML =
      '<h3>What you demonstrated</h3>' +
      '<ul class="checklist">' +
      '<li>Theoretical chance is a model property; experimental proportions come from counts.</li>' +
      '<li>Small samples wander; larger samples often approach theory without guaranteeing perfection.</li>' +
      '<li>Two-dice sums are unequal because combinations have different numbers of ways.</li>' +
      '<li>Fair games balance expected points — publish the arithmetic, then simulate.</li>' +
      '</ul>' +
      '<p>Challenge spinner: ' + (state.game.challengeCorrect ? 'solved with matching expectations.' : 'revisit the calculation — E[A] and E[B] both equal 1.') + '</p>';
  }

  /* ---------- Wire events ---------- */
  function bind() {
    $$('.nav-btn').forEach((btn) => {
      btn.addEventListener('click', () => showPanel(btn.dataset.panel));
    });

    $('#btnStartCoin').addEventListener('click', () => showPanel('coin'));
    $('#btnHowKeys').addEventListener('click', () => {
      const el = $('#welcomeKeys');
      el.hidden = !el.hidden;
    });

    $('#btnResetAll').addEventListener('click', () => {
      clearStorage();
      state.completed = { coin: false, dice: false, game: false };
      state.coin = { predicted: null, skippedPredict: false, last: null, compare: null, p: 0.5 };
      state.dice = { pred: null, last: null, mode: 'sums' };
      state.game = { outcomes: defaultFairOutcomes(), lastAnalysis: null, lastSim: null, challengeAnswered: false, challengeCorrect: false };
      $('#coinBias').value = 50;
      updateBiasLabel();
      $('#coinPredictFeedback').hidden = true;
      $('#coinFeedback').hidden = true;
      $('#coinCompareCard').hidden = true;
      $('#dicePredictFeedback').hidden = true;
      $('#diceFeedback').hidden = true;
      $('#gameFeedback').hidden = true;
      $('#challengeFeedback').hidden = true;
      $$('[data-sum-pred]').forEach((b) => b.setAttribute('aria-pressed', 'false'));
      $$('[data-challenge]').forEach((b) => b.setAttribute('aria-pressed', 'false'));
      renderOutcomeEditor(state.game.outcomes);
      updateProgress();
      showPanel('welcome');
      showFeedback($('#welcomeKeys'), 'All progress cleared from memory and local browser storage.', 'ok');
      $('#welcomeKeys').hidden = false;
    });

    // Coin
    $('#coinBias').addEventListener('input', updateBiasLabel);
    $('#coinLockPredict').addEventListener('click', () => {
      const v = Number($('#coinPredictHeads').value);
      if (v < 0 || v > 10 || Number.isNaN(v)) {
        showFeedback($('#coinPredictFeedback'), 'Enter a whole number from 0 to 10.', 'warn');
        return;
      }
      state.coin.predicted = v;
      state.coin.skippedPredict = false;
      showFeedback($('#coinPredictFeedback'),
        'Locked: you expect about ' + v + ' heads in 10 fair flips. Theory says 5 on average, but any integer 0–10 can appear in a short run.',
        'ok');
    });
    $('#coinSkipPredict').addEventListener('click', () => {
      state.coin.skippedPredict = true;
      state.coin.predicted = null;
      showFeedback($('#coinPredictFeedback'), 'Prediction skipped — jump into the experiment whenever you like.', 'ok');
    });
    $('#coinHint1').addEventListener('click', () => {
      showFeedback($('#coinPredictFeedback'),
        'Scaffold: for a fair coin, the theoretical average is 10 × ½ = 5 heads. Real runs of 10 often land somewhere nearby — or sometimes far away.',
        'warn');
    });
    $('#coinHint2').addEventListener('click', () => {
      showFeedback($('#coinFeedback'),
        'Try P(heads)=0 or 1 first (always tails / always heads). Then set 50% and compare 10 vs 1,000 trials. Theory stays fixed; the pink bars move.',
        'warn');
    });
    $('#coinRun').addEventListener('click', () => runCoin(Number($('#coinTrials').value)));
    $('#coinCompareSizes').addEventListener('click', compareSampleSizes);
    $('#coinReset').addEventListener('click', () => {
      state.coin.last = null;
      state.coin.compare = null;
      $('#coinCompareCard').hidden = true;
      $('#coinFeedback').hidden = true;
      $('#coinStats').innerHTML = '<span class="pill">Trials: —</span><span class="pill">Heads: —</span><span class="pill">Tails: —</span>';
      $('#coinChart').innerHTML = '';
      $('#coinTable tbody').innerHTML = '<tr><td>Heads</td><td>—</td><td>—</td><td>—</td></tr><tr><td>Tails</td><td>—</td><td>—</td><td>—</td></tr>';
    });
    $('#coinDone').addEventListener('click', () => {
      if (!state.coin.last && !state.coin.compare) {
        showFeedback($('#coinFeedback'), 'Run at least one experiment (or the sample-size comparison) before marking complete.', 'warn');
        return;
      }
      state.completed.coin = true;
      updateProgress();
      showPanel('dice');
    });

    // Dice
    $$('[data-sum-pred]').forEach((btn) => {
      btn.addEventListener('click', () => {
        $$('[data-sum-pred]').forEach((b) => b.setAttribute('aria-pressed', 'false'));
        btn.setAttribute('aria-pressed', 'true');
        state.dice.pred = btn.dataset.sumPred;
        let msg = '';
        let kind = 'ok';
        if (state.dice.pred === '7') {
          msg = 'Correct direction: 7 has six ordered pairs; 12 has one. Run the simulation to see frequencies.';
        } else if (state.dice.pred === '12') {
          msg = 'Counterexample: 12 only as (6,6). 7 appears as (1,6),(2,5),(3,4),(4,3),(5,2),(6,1). So 7 is more likely.';
          kind = 'err';
        } else {
          msg = 'They are not equal. Ways for 7: 6 out of 36. Ways for 12: 1 out of 36.';
          kind = 'err';
        }
        showFeedback($('#dicePredictFeedback'), msg, kind);
      });
    });
    $('#diceSkipPred').addEventListener('click', () => {
      state.dice.pred = 'skip';
      $$('[data-sum-pred]').forEach((b) => b.setAttribute('aria-pressed', 'false'));
      showFeedback($('#dicePredictFeedback'), 'Skipped — explore the chart when ready.', 'ok');
    });
    $('#diceHint1').addEventListener('click', () => {
      showFeedback($('#dicePredictFeedback'),
        'List pairs that make each sum. More pairs ⇒ higher theoretical probability when each face pair is equally likely.',
        'warn');
    });
    $('#diceHint2').addEventListener('click', () => {
      showFeedback($('#diceFeedback'),
        '36 equally likely (die1, die2) pairs. Histogram of sums peaks in the middle. Faces alone stay flat near 1/6.',
        'warn');
    });
    $('#diceRun').addEventListener('click', runDice);
    $('#diceReset').addEventListener('click', () => {
      state.dice.last = null;
      $('#diceFeedback').hidden = true;
      $('#diceChart').innerHTML = '';
      $('#diceTable tbody').innerHTML = '';
    });
    $('#diceDone').addEventListener('click', () => {
      if (!state.dice.last) {
        showFeedback($('#diceFeedback'), 'Run a simulation first so the chart and table show real trial data.', 'warn');
        return;
      }
      state.completed.dice = true;
      updateProgress();
      showPanel('game');
    });

    // Game
    $('#gameAddOutcome').addEventListener('click', () => {
      const list = readOutcomesFromDom();
      list.push({ label: 'New', probability: 0, pointsA: 0, pointsB: 0 });
      renderOutcomeEditor(list);
    });
    $('#gameLoadFair').addEventListener('click', () => renderOutcomeEditor(defaultFairOutcomes()));
    $('#gameLoadUnfair').addEventListener('click', () => renderOutcomeEditor(defaultUnfairOutcomes()));
    $('#gameAnalyze').addEventListener('click', analyzeGameUI);
    $('#gameSimulate').addEventListener('click', simulateGameUI);
    $('#gameReset').addEventListener('click', () => {
      renderOutcomeEditor(defaultFairOutcomes());
      state.game.lastAnalysis = null;
      state.game.lastSim = null;
      $('#gameFeedback').hidden = true;
      $('#gameStats').innerHTML = '<span class="pill">E[A]: —</span><span class="pill">E[B]: —</span><span class="pill">Advantage A: —</span>';
      $('#gameTable tbody').innerHTML = '';
    });
    $('#gameHint').addEventListener('click', () => {
      showFeedback($('#gameFeedback'),
        'Make Σ probabilities = 1. Then compute E[A] and E[B]. If A gets 2 on heads and B gets 1 on tails with a fair coin, E[A]=1 and E[B]=0.5 — unfair.',
        'warn');
    });

    $$('[data-challenge]').forEach((btn) => {
      btn.addEventListener('click', () => {
        $$('[data-challenge]').forEach((b) => b.setAttribute('aria-pressed', 'false'));
        btn.setAttribute('aria-pressed', 'true');
      });
    });
    $('#challengeCheck').addEventListener('click', checkChallenge);
    $('#challengeHint').addEventListener('click', () => {
      showFeedback($('#challengeFeedback'),
        'Scaffold: E[A] = (1/4)·3 + (1/4)·0 + (1/4)·1 + (1/4)·0. E[B] = (1/4)·0 + (1/4)·3 + (1/4)·0 + (1/4)·1. Compare the two totals.',
        'warn');
    });
    $('#challengeRetry').addEventListener('click', () => {
      state.game.challengeAnswered = false;
      state.game.challengeCorrect = false;
      $$('[data-challenge]').forEach((b) => b.setAttribute('aria-pressed', 'false'));
      $('#challengeFeedback').hidden = true;
      save();
    });
    $('#gameDone').addEventListener('click', () => {
      if (!state.game.lastAnalysis?.valid && !state.game.lastSim) {
        showFeedback($('#gameFeedback'), 'Analyse or simulate your rules at least once.', 'warn');
        return;
      }
      if (!state.game.challengeAnswered) {
        showFeedback($('#challengeFeedback'), 'Attempt the final spinner challenge (you can retry freely).', 'warn');
        return;
      }
      state.completed.game = true;
      updateProgress();
      showPanel('summary');
    });

    $('#summaryReplay').addEventListener('click', () => showPanel('welcome'));
    $('#summaryPractice').addEventListener('click', () => {
      showFeedback($('#practiceIdea'),
        'Offline follow-up: with two coins, list all 4 face pairs. Which outcomes make exactly one head? Design a points game that is fair using those four outcomes, then test it here by entering the probabilities.',
        'ok');
      $('#practiceIdea').hidden = false;
    });
  }

  function init() {
    load();
    if (!state.game.outcomes.length) state.game.outcomes = defaultFairOutcomes();
    $('#coinBias').value = String(Math.round(state.coin.p * 100));
    updateBiasLabel();
    renderOutcomeEditor(state.game.outcomes);
    setupChallenge();
    bind();
    updateProgress();
    // Make section headings focusable for a11y after nav
    $$('.panel h2').forEach((h) => { if (!h.hasAttribute('tabindex')) h.tabIndex = -1; });
    showPanel(state.panel === 'summary' ? 'welcome' : (state.panel || 'welcome'));
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
