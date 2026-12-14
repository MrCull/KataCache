// Shared mock behaviour for the round 2 directions. Each page sets window.CFG,
// then styles this markup its own way. Static sample data, no network.
{
const C = window.CFG || {}
const MOD = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent) ? '⌘' : 'Ctrl '
const LANGS = [['csharp', 'C#', 'Solution.cs'], ['javascript', 'JavaScript', 'solution.js'], ['typescript', 'TypeScript', 'solution.ts']]
const LMETA = { csharp: ['C#', 'Typed and fast. Runs on .NET in your browser.'], javascript: ['JS', 'The language of the web. Quick to start.'], typescript: ['TS', 'JavaScript with types, checked as you type.'] }
const badge = (v) => `<span class="lb" data-l="${v}" aria-hidden="true">${LMETA[v][0]}</span>`
const lname = (v) => LANGS.find((l) => l[0] === v)[1]
const DIFFS = [['warm-up', 'Warm-up', 'Warm-ups'], ['easy', 'Easy', 'Easy'], ['medium', 'Medium', 'Medium']]
const P = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`
const ICON = {
  plus: P('<path d="M12 5v14M5 12h14"/>'),
  bars: P('<path d="M5 20V13M10 20V9M15 20V11M20 20V4"/>'),
  swap: P('<path d="M4 8h13l-3-3M20 16H7l3 3"/>'),
  pair: P('<circle cx="7.5" cy="12" r="3.5"/><circle cx="16.5" cy="12" r="3.5"/><path d="M11 12h2"/>'),
  braces: P('<path d="M9 4H8a2 2 0 0 0-2 2v3a2 2 0 0 1-2 2 2 2 0 0 1 2 2v3a2 2 0 0 0 2 2h1M15 4h1a2 2 0 0 1 2 2v3a2 2 0 0 0 2 2 2 2 0 0 0-2 2v3a2 2 0 0 1-2 2h-1"/>'),
  copy: P('<rect x="8" y="8" width="12" height="12" rx="2.5"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>'),
  find: P('<circle cx="11" cy="11" r="6"/><path d="M20 20l-4.2-4.2"/>'),
  mirror: P('<path d="M12 3v18M8 7l-4 5 4 5M16 7l4 5-4 5"/>'),
  chain: P('<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>'),
  trend: P('<path d="M3 17l6-6 4 4 8-8M15 7h6v6"/>'),
  stairs: P('<path d="M3 20h5v-5h5v-5h5V5h3"/>'),
  tree: P('<circle cx="12" cy="5" r="2.2"/><circle cx="6" cy="18" r="2.2"/><circle cx="18" cy="18" r="2.2"/><circle cx="12" cy="18" r="2.2"/><path d="M12 7.2v8.6M10.6 6.8L7 16M13.4 6.8L17 16"/>'),
  grid: P('<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M8.5 8.5h2v2h-2zM13.5 13.5h2v2h-2zM13.5 8.5h2v2h-2z" fill="currentColor"/>'),
}
const ui = {
  search: P('<circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4-4"/>'),
  chev: P('<path d="M9 6l6 6-6 6"/>'),
  back: P('<path d="M15 6l-6 6 6 6"/>'),
  check: P('<path d="M5 12.5l4.5 4.5L19 7.5"/>'),
  play: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l11-6.5z" fill="currentColor"/></svg>',
  stop: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="6.5" y="6.5" width="11" height="11" rx="2" fill="currentColor"/></svg>',
  reset: P('<path d="M4 12a8 8 0 1 0 2.4-5.7M4 4v4.5h4.5"/>'),
  sun: P('<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M4.6 4.6l1.4 1.4M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4L6 18M18 6l1.4-1.4"/>'),
  moon: P('<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/>'),
  gridv: P('<rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="4" width="7" height="7" rx="1.5"/><rect x="4" y="13" width="7" height="7" rx="1.5"/><rect x="13" y="13" width="7" height="7" rx="1.5"/>'),
  listv: P('<path d="M9 6h11M9 12h11M9 18h11"/><circle cx="4.5" cy="6" r="1" fill="currentColor"/><circle cx="4.5" cy="12" r="1" fill="currentColor"/><circle cx="4.5" cy="18" r="1" fill="currentColor"/>'),
  flame: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.5c.6 3-1.4 4.6-2.8 6.3C7.6 10.7 6.5 12.6 6.5 15a5.5 5.5 0 0 0 11 0c0-2.4-1-4.4-2.4-5.7-.3 1.4-1 2.4-2.1 2.9.6-3.4-.2-7.2-1-9.7z" fill="currentColor"/></svg>',
  arrow: P('<path d="M5 12h14M13 6l6 6-6 6"/>'),
  eye: P('<path d="M2.5 12s3.5-6.5 9.5-6.5S21.5 12 21.5 12s-3.5 6.5-9.5 6.5S2.5 12 2.5 12z"/><circle cx="12" cy="12" r="2.8"/>'),
  lock: P('<rect x="5" y="10.5" width="14" height="10" rx="2.5"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/>'),
  bulb: P('<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z"/>'),
}
// id, title, difficulty, summary, topics, best score or null, icon, hue
const LIST = [
  ['add-up-two-numbers', 'Add up two numbers', 'warm-up', 'Return the sum of two whole numbers.', ['arithmetic'], 100, 'plus', 205],
  ['biggest-value', 'Biggest value', 'warm-up', 'Loop through a list and return the largest number.', ['arrays'], 100, 'bars', 150],
  ['reverse-a-string', 'Reverse a string', 'warm-up', 'Return the characters of a string in reverse order.', ['strings'], null, 'swap', 30],
  ['pair-sum', 'Pair sum', 'easy', 'Find two positions whose values add up to the target.', ['arrays', 'hashing'], 60, 'pair', 260],
  ['balanced-brackets', 'Balanced brackets', 'easy', 'Check every bracket is closed by its partner, in order.', ['strings', 'stacks'], 100, 'braces', 330],
  ['duplicate-detector', 'Duplicate detector', 'easy', 'Report whether any value appears more than once.', ['arrays', 'hashing'], null, 'copy', 190],
  ['exact-sorted-lookup', 'Exact sorted lookup', 'easy', 'Find a value’s position in a sorted list, or report it missing.', ['binary search'], null, 'find', 45],
  ['normalised-palindrome', 'Normalised palindrome', 'easy', 'Does text read the same both ways, ignoring case and punctuation?', ['strings', 'two pointers'], null, 'mirror', 290],
  ['reverse-a-list', 'Reverse a list', 'easy', 'Reverse a singly linked list and return its new head.', ['linked lists'], null, 'chain', 175],
  ['single-trade-profit', 'Single-trade profit', 'easy', 'Find the best gain from buying one day and selling later.', ['arrays', 'sliding window'], null, 'trend', 140],
  ['staircase-counts', 'Staircase counts', 'easy', 'Count the ways to climb stairs one or two steps at a time.', ['dynamic programming'], null, 'stairs', 15],
  ['tree-depth', 'Tree depth', 'easy', 'Find how many levels a binary tree has.', ['trees', 'recursion'], null, 'tree', 120],
  ['count-islands', 'Count islands', 'medium', 'Count the separate patches of land in a grid map.', ['graphs', 'matrices'], null, 'grid', 220],
]
const CODE = {
  csharp: `public class Solution
{
    public int[] PairSum(int[] numbers, int target)
    {
        var seen = new Dictionary<int, int>();
        for (var j = 0; j < numbers.Length; j++)
        {
            // Have we already met this number's partner?
            if (seen.TryGetValue(target - numbers[j], out var i))
                return [i, j];
            seen.TryAdd(numbers[j], j);
        }
        return [];
    }
}`,
  javascript: `export function pairSum(numbers, target) {
  const seen = new Map()
  for (let j = 0; j < numbers.length; j++) {
    // Have we already met this number's partner?
    const i = seen.get(target - numbers[j])
    if (i !== undefined) return [i, j]
    if (!seen.has(numbers[j])) seen.set(numbers[j], j)
  }
  return []
}`,
  typescript: `export function pairSum(numbers: number[], target: number): number[] {
  const seen = new Map<number, number>()
  for (let j = 0; j < numbers.length; j++) {
    // Have we already met this number's partner?
    const i = seen.get(target - numbers[j])
    if (i !== undefined) return [i, j]
    if (!seen.has(numbers[j])) seen.set(numbers[j], j)
  }
  return []
}`,
}
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const KW = 'public|class|var|for|if|return|new|out|export|function|const|let|undefined|int|number'
const RX = new RegExp(`(//.*)|(\\b\\d+\\b)|\\b(${KW})\\b|\\b([A-Z]\\w*)\\b|\\b(\\w+)(?=\\s*[(<])`, 'g')
const hl = (src) => esc(src).replace(RX, (m, c, n, k, t, f) =>
  c ? `<i class="tc">${c}</i>` : n ? `<i class="tn">${n}</i>` : k ? `<i class="tk">${k}</i>` : t ? `<i class="tt">${t}</i>` : `<i class="tf">${f}</i>`)
const CASES = [['[4, 8, 1, 6]', '10', '[0, 3]'], ['[5]', '10', '[]'], ['[3, 3]', '6', '[0, 1]']]
const S = { ptab: 'desc', hintUsed: false, revealed: false, revealedEarly: false, confirm: false, q: '', lang: 'csharp', diff: '', pane: 'problem', run: 'idle', hint: 0, pal: false, sel: 0, layout: C.layout || 'grid' }
const root = document.documentElement
const hashTheme = () => (location.hash.match(/-(light|dark)$/) || [])[1]
function initialTheme() {
  let saved
  try { saved = localStorage.getItem('kc-theme') } catch {}
  return hashTheme() || saved || root.dataset.theme || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')
}
root.dataset.theme = initialTheme()
const dname = (d) => DIFFS.find((x) => x[0] === d)[1]
const lvl = (d) => {
  const n = { 'warm-up': 1, easy: 2, medium: 3 }[d]
  return `<span class="lvl" data-d="${d}"><svg viewBox="0 0 14 12" aria-hidden="true">${[0, 1, 2].map((i) => `<rect x="${i * 5}" y="${8 - i * 4}" width="3.2" height="${4 + i * 4}" rx="1" class="${i < n ? 'on' : ''}"/>`).join('')}</svg>${dname(d)}</span>`
}
const ring = (p, r = 9) => {
  const c = 2 * Math.PI * r
  return `<svg class="ring" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="${r}" class="rt"/><circle cx="12" cy="12" r="${r}" class="rf" stroke-dasharray="${c}" stroke-dashoffset="${c * (1 - p)}"/></svg>`
}
const state = (b) => b === 100 ? `<span class="state" data-s="solved">${ui.check}<span>Solved</span></span>`
  : b ? `<span class="state" data-s="tried">${ring(b / 100)}<span>Best ${b}</span></span>`
  : `<span class="state" data-s="new"><i class="dot"></i><span>Not started</span></span>`
const solved = LIST.filter((x) => x[5] === 100).length
// Colour comes from the challenge's main topic, so the same colour always means the same kind of problem.
const TOPIC_HUE = { arithmetic: 210, arrays: 255, strings: 22, stacks: 335, hashing: 190, 'binary search': 45, 'two pointers': 295, 'linked lists': 172, 'sliding window': 140, 'dynamic programming': 8, trees: 115, graphs: 228 }
const FLAGS = { 'balanced-brackets': ['hint'], 'biggest-value': ['revealed'] }
const ico = (x) => `<span class="ico" style="--h:${TOPIC_HUE[x[4][0]] ?? 220}" title="${x[4][0]}">${ICON[x[6]]}</span>`
const flagChips = (fs) => fs.map((f) => f === 'hint' ? `<span class="flag">${ui.bulb}Hint used</span>` : `<span class="flag">${ui.eye}Solution revealed</span>`).join('')

function row(x, n) {
  return `<li class="item" style="--i:${n}"><a class="row" href="#solve" data-id="${x[0]}" style="--vt:c-${x[0]}">
    ${ico(x)}
    <span class="txt"><span class="name">${x[1]}</span><span class="desc">${x[3]}</span>${FLAGS[x[0]] ? `<span class="flags">${flagChips(FLAGS[x[0]])}</span>` : ''}</span>
    <span class="topics">${x[4].map((t) => `<span class="tag">${t}</span>`).join('')}</span>
    ${lvl(x[2])}${state(x[5])}<span class="go">${ui.chev}</span></a></li>`
}
function catalogue() {
  const match = (x) => (!S.diff || x[2] === S.diff) && (!S.q || (x[1] + ' ' + x[4].join(' ')).toLowerCase().includes(S.q.toLowerCase()))
  const rows = LIST.filter(match)
  let n = 0
  const groups = DIFFS.map(([d, , plural]) => {
    const xs = rows.filter((x) => x[2] === d)
    return xs.length ? `<section class="grp" data-d="${d}"><h2>${plural}<span class="n">${xs.length}</span></h2><ul class="list">${xs.map((x) => row(x, n++)).join('')}</ul></section>` : ''
  }).join('')
  const pair = LIST[3]
  return `<section class="cat">
  <div class="langbar" role="radiogroup" aria-label="Language you're practising">
    <span class="lbl">I'm practising</span>
    ${LANGS.map(([v, t]) => `<button type="button" role="radio" aria-checked="${v === S.lang}" data-lang="${v}">${badge(v)}<span>${t}</span></button>`).join('')}
  </div>
  <div class="head">
    <div class="ht"><h1>${C.catTitle || 'Challenges'}</h1><p class="sub">${C.catLede || ''}</p></div>
    <div class="summary" aria-label="Your progress">
      <div class="big">${ring(solved / LIST.length, 10)}<span><b>${solved}</b>/${LIST.length}</span></div>
      <dl><div><dt>Solved</dt><dd>${solved}</dd></div><div><dt>In progress</dt><dd>1</dd></div><div><dt>Day streak</dt><dd>4</dd></div></dl>${C.summaryExtra || ''}
    </div>
  </div>
  <a class="resume" href="#solve">${ico(pair)}<span class="rtx"><span class="rk">Continue where you left off</span><span class="rn">Pair sum <span>· ${lname(S.lang)} · best 60</span></span></span><span class="rb">Resume ${ui.arrow}</span></a>
  <div class="filters">
    <label class="search">${ui.search}<span class="vh">Filter challenges</span><input id="q" type="search" placeholder="Filter, or press ${MOD.trim()}+K anywhere" value="${esc(S.q)}" autocomplete="off"></label>
    <div class="seg" role="radiogroup" aria-label="Difficulty">${[['', 'All'], ...DIFFS].map(([v, t]) => `<button type="button" role="radio" aria-checked="${v === S.diff}" data-diff="${v}">${t}</button>`).join('')}</div>
    ${C.layoutToggle ? `<div class="seg view" role="radiogroup" aria-label="View">${[['grid', 'Grid', ui.gridv], ['list', 'List', ui.listv]].map(([v, t, i]) => `<button type="button" role="radio" aria-checked="${v === S.layout}" aria-label="${t} view" data-layout="${v}">${i}</button>`).join('')}</div>` : ''}
  </div>
  <div class="groups">${groups || '<div class="empty"><p>No challenges match.</p><button type="button" id="clear" class="btn">Clear filters</button></div>'}</div>
</section>`
}
function console_() {
  const run = S.run
  if (run === 'done') return `<div class="win">
    <div class="burst" aria-hidden="true">${Array.from({ length: 14 }, (_, i) => `<i style="--a:${i * 25.7}deg;--c:${(C.confetti || ['#888'])[i % (C.confetti || ['#888']).length]}"></i>`).join('')}</div>
    <div class="wtop"><span class="wcheck">${ui.check}</span><div><h3>${C.solvedTitle || 'Solved'}${(S.hintUsed || S.revealedEarly) ? `<span class="flags">${flagChips([...(S.hintUsed ? ['hint'] : []), ...(S.revealedEarly ? ['revealed'] : [])])}</span>` : ''}</h3><p>All 24 tests pass. Time counts editing and running, not pauses over 5 minutes.</p></div></div>
    <dl class="wstats"><div><dt>Time</dt><dd>4m 12s</dd></div><div><dt>Runs</dt><dd>3</dd></div><div><dt>Submits</dt><dd>1</dd></div><div><dt>Score</dt><dd>100</dd></div></dl>
    <div class="wacts"><a class="next" href="#catalogue" data-next>Next: Duplicate detector ${ui.arrow}</a>
    <button type="button" class="btn" data-lang="${S.lang === 'javascript' ? 'typescript' : 'javascript'}">${badge(S.lang === 'javascript' ? 'typescript' : 'javascript')}Try it in ${S.lang === 'javascript' ? 'TypeScript' : 'JavaScript'}</button>
    <button type="button" class="btn ghost" id="compare">${ui.eye}Compare with the reference</button></div></div>`
  const live = run === 'examples' || run === 'submit'
  const cases = CASES.map((c, i) => {
    const s = run === 'passed' ? 'pass' : live ? (i === 0 ? 'running' : 'queued') : 'idle'
    return `<li class="case" data-s="${s}"><span class="cs">${s === 'pass' ? ui.check : ''}</span><span class="cl">Case ${i + 1}</span><code>numbers = ${c[0]}, target = ${c[1]}</code><span class="arrow">→</span><code class="out">${c[2]}</code><span class="ms">${s === 'pass' ? (i + 1) + ' ms' : ''}</span></li>`
  }).join('')
  const msg = run === 'idle' ? `Run the examples to check your approach, then submit to run all 24 tests.`
    : run === 'passed' ? `<b>3 of 3 examples pass.</b> Submit to run the full suite.`
    : `<span class="spin"></span>Running ${run === 'examples' ? 'examples' : 'all 24 tests'}… <span id="done">0</span> of ${run === 'examples' ? 3 : 24}`
  return `<div class="cmsg" data-run="${run}">${msg}</div><div class="meter"><i id="meter"></i></div><ul class="cases">${cases}</ul>`
}
function descTab() {
  return `
        <h1>Pair sum</h1>
        <div class="pmeta">${lvl('easy')}<span class="tag">arrays</span><span class="tag">hashing</span><span class="best">Best 60</span></div>
        <p>Find distinct positions <code>i &lt; j</code> where <code>numbers[i] + numbers[j]</code> equals <code>target</code>. Return the pair with the smallest <code>i</code>, breaking ties by the smallest <code>j</code>. Return <code>[]</code> if none qualify.</p>
        <p>Keep the input intact, and aim for linear time.</p>
        <h2>Examples</h2>
        <div class="ex"><div><span class="k">Input</span><code>numbers = [4, 8, 1, 6], target = 10</code></div><div><span class="k">Output</span><code>[0, 3]</code></div><p>4 + 6 = 10</p></div>
        <div class="ex"><div><span class="k">Input</span><code>numbers = [5], target = 10</code></div><div><span class="k">Output</span><code>[]</code></div><p>One entry can’t be used twice.</p></div>
        <h2>Constraints</h2>
        <ul class="cons"><li><code>0 ≤ numbers.length ≤ 100,000</code></li><li><code>−10⁸ ≤ numbers[i], target ≤ 10⁸</code></li></ul>
        <p class="stuck">Stuck? <button type="button" class="link" data-ptab="hints">${ui.bulb}See hints</button></p>`
}
const HINTS = ['For each number, its partner is <code>target − number</code>.', 'What could tell you, in one step, whether you have already seen that partner?', 'A map from value to position does it. Store each number after checking for its partner, so it never pairs with itself.']
function hintsTab() {
  return `<h1>Hints</h1><p class="muted">Reveal them one at a time. Using any hint adds a “Hint used” tag to this solve. It doesn’t change your score.</p>
    ${HINTS.slice(0, S.hint).map((h, i) => `<div class="hint">${ui.bulb}<p><b>Hint ${i + 1}.</b> ${h}</p></div>`).join('')}
    ${S.hint < HINTS.length ? `<button type="button" class="btn hintb" id="hint">${ui.bulb}Show hint ${S.hint + 1} of ${HINTS.length}</button>` : ''}`
}
function solTab() {
  const solved = S.run === 'done' && !S.revealedEarly
  if (!S.revealed) return `<h1>Solutions</h1><div class="lockcard">${ui.lock}
    ${S.confirm ? `<h3>Are you sure?</h3><p>${solved ? 'You’ve solved it, so this won’t add a tag.' : 'You haven’t solved this yet. Revealing the solution now adds a “Solution revealed” tag when you solve it. Reset and solve it again cleanly to clear the tag.'}</p>
      <div class="lacts"><button type="button" class="btn primary" id="reveal">Reveal solution</button><button type="button" class="btn ghost" id="notyet">Not yet</button></div>`
    : `<h3>Reference solution and explanation</h3><p>Have a go first. When you’re ready, you can reveal it.</p><div class="lacts"><button type="button" class="btn" id="askreveal">${ui.eye}Show solution</button></div>`}</div>`
  return `<h1>Reference solution</h1>${S.revealedEarly ? `<p><span class="flags">${flagChips(['revealed'])}</span></p>` : ''}
    <p>Walk the list once, keeping a map from each value to its first position. For each number, look up <code>target − number</code>. If it is there, you have the pair with the smallest <code>i</code>. Storing a value only the first time keeps the earliest position for ties.</p>
    <p class="muted">Linear time, linear extra space.</p>
    <pre class="ref">${hl(CODE[S.lang])}</pre>`
}
function solve() {
  const code = CODE[S.lang]
  const L = LANGS.find((l) => l[0] === S.lang)
  const lines = code.split('\n')
  const cur = S.lang === 'csharp' ? 9 : 5
  return `<section class="ws" data-pane="${S.pane}">
  <div class="wsh">
    <a class="crumb" href="#catalogue">${ui.back}<span>Challenges</span></a>
    <span class="slash">/</span><span class="wtitle">Pair sum</span>
    <div class="seg wlang" role="radiogroup" aria-label="Language">${LANGS.map(([v, t]) => `<button type="button" role="radio" aria-checked="${v === S.lang}" data-lang="${v}">${badge(v)}<span>${t}</span></button>`).join('')}</div>
    <span class="sp"></span>${lvl('easy')}
  </div>
  <div class="mtabs" role="tablist" aria-label="Panes"><button type="button" role="tab" aria-selected="${S.pane === 'problem'}" data-pane="problem">Problem</button><button type="button" role="tab" aria-selected="${S.pane === 'code'}" data-pane="code">Code</button></div>
  <div class="split">
    <article class="prob">
      <div class="ptabs" role="tablist">${[['desc', 'Description'], ['hints', 'Hints'], ['sol', 'Solutions']].map(([v, t]) => `<button type="button" role="tab" aria-selected="${S.ptab === v}" class="${S.ptab === v ? 'on' : ''}" data-ptab="${v}">${t}</button>`).join('')}</div>
      <div class="pbody">${S.ptab === 'hints' ? hintsTab() : S.ptab === 'sol' ? solTab() : descTab()}
      </div>
    </article>
    <div class="ide" data-run="${S.run}">
      <div class="itop"><div class="file"><span class="fdot"></span>${L[2]}</div><span class="sp"></span>
        <div class="seg sm" role="radiogroup" aria-label="Function style"><button type="button" role="radio" aria-checked="true" data-style>Method</button><button type="button" role="radio" aria-checked="false" data-style>Lambda</button></div>
        <button type="button" class="icon" id="reset" aria-label="Reset code">${ui.reset}</button></div>
      <div class="ed">
        <div class="gut" aria-hidden="true">${lines.map((_, i) => `<span${i + 1 === cur ? ' class="cur"' : ''}>${i + 1}</span>`).join('')}</div>
        <pre class="code" contenteditable="true" spellcheck="false" aria-label="Code editor">${hl(code).split('\n').map((l, i) => `<span class="ln${i + 1 === cur ? ' cur' : ''}">${l || ' '}</span>`).join('')}</pre>
        <div class="mini" aria-hidden="true">${lines.map((l) => `<i style="margin-left:${(l.length - l.trimStart().length) * 1.2}px;width:${Math.min(l.trim().length * 1.3, 64)}px"></i>`).join('')}</div>
      </div>
      <div class="con">
        <div class="ctop"><div class="ctabs"><button type="button" class="on">Tests</button><button type="button">Console</button></div><span class="sp"></span>
          <div class="acts"><button type="button" class="btn ghost" id="stop" ${S.run === 'examples' || S.run === 'submit' ? '' : 'disabled'}>${ui.stop}<span>Stop</span></button>
          <button type="button" class="btn" id="run">${ui.play}<span>Run</span><kbd>${MOD}↵</kbd></button>
          <button type="button" class="btn primary" id="submit"><span>Submit</span><kbd>${MOD}⇧↵</kbd></button></div></div>
        <div class="cbody" aria-live="polite">${console_()}</div>
      </div>
      <div class="status"><span>${L[1]}</span><span>${S.lang === 'csharp' ? '.NET 11' : 'QuickJS'}</span><span class="sp"></span><span>Saved on this device</span><span>Ln ${cur}, Col 13</span></div>
    </div>
  </div>
</section>`
}
function palette() {
  const xs = LIST.filter((x) => !S.palq || (x[1] + ' ' + x[4].join(' ')).toLowerCase().includes(S.palq.toLowerCase()))
  return `<div class="pal" role="dialog" aria-modal="true" aria-label="Search challenges"><div class="palbox">
    <label class="palin">${ui.search}<input id="palq" placeholder="Search challenges…" value="${esc(S.palq || '')}" autocomplete="off"><kbd>esc</kbd></label>
    <ul class="pall">${xs.map((x, i) => `<li><a href="#solve" class="palr${i === S.sel ? ' sel' : ''}">${ico(x)}<span>${x[1]}</span>${lvl(x[2])}</a></li>`).join('') || '<li class="palnone">No matches</li>'}</ul>
    <div class="palf"><span><kbd>↑</kbd><kbd>↓</kbd> move</span><span><kbd>↵</kbd> open</span></div></div></div>`
}
function welcome() {
  return `<div class="pal welcome" role="dialog" aria-modal="true" aria-labelledby="wh"><div class="wbox">
    <h2 id="wh">Which language do you want to practise?</h2>
    <p>Every challenge works in all three. You can switch any time, even halfway through a challenge.</p>
    <div class="wopts">${LANGS.map(([v, t]) => `<button type="button" class="wopt" data-pick="${v}">${badge(v)}<span class="wt">${t}</span><span class="wd">${LMETA[v][1]}</span></button>`).join('')}</div>
  </div></div>`
}
const shell = `<header class="bar">
  <a class="logo" href="#catalogue">${C.logo || ''}<span>KataCache</span></a>
  <nav class="nav"><a href="#catalogue" data-v="catalogue">Challenges</a><a href="#solve" data-v="solve" class="cont">Continue<span>: Pair sum</span></a></nav>
  <span class="sp"></span>
  <button type="button" class="theme" id="theme" aria-label="Switch light or dark mode"><span class="sun">${ui.sun}</span><span class="moon">${ui.moon}</span></button>
  <span class="streak" title="4 day streak">${ui.flame}<b>4</b></span>
</header><main id="view"></main><div id="palroot"></div>`
document.body.insertAdjacentHTML('afterbegin', shell)
const view = document.getElementById('view')
let timer, from = ''
function render() {
  const r = location.hash.slice(1).replace(/-(light|dark)$/, '')
  const ht = hashTheme(); if (ht) root.dataset.theme = ht
  document.body.dataset.layout = S.layout
  const v = r === 'solve' || r === 'solved' ? 'solve' : 'catalogue'
  if (r !== 'welcome' && document.querySelector('.welcome')) document.getElementById('palroot').innerHTML = ''
  if (r === 'solved') { S.run = 'done'; S.pane = 'code' }
  if (r === 'solve' && from === 'solved') { S.run = 'idle'; S.pane = 'problem' }
  document.body.dataset.view = v
  view.innerHTML = v === 'solve' ? solve() : catalogue()
  // Entrance motion plays on arrival only, never on filter changes, so nothing jumps while browsing.
  document.body.classList.toggle('enter', render.v !== v)
  let seen; try { seen = localStorage.getItem('kc-lang') } catch {}
  if (r === 'welcome' || (!seen && !render.v && !location.hash)) document.getElementById('palroot').innerHTML = welcome()
  render.v = v
  from = r
  for (const a of document.querySelectorAll('.nav a')) a.setAttribute('aria-current', a.dataset.v === v ? 'page' : 'false')
}
function setRun(s) {
  S.run = s
  const b = document.querySelector('.cbody')
  if (!b) return render()
  b.innerHTML = console_()
  const live = s === 'examples' || s === 'submit'
  document.getElementById('stop').disabled = !live
  document.querySelector('.ide').dataset.run = s
}
function go(mode) {
  clearInterval(timer)
  setRun(mode)
  const total = mode === 'examples' ? 3 : 24
  let n = 0
  timer = setInterval(() => {
    n++
    const m = document.getElementById('meter'), d = document.getElementById('done')
    if (m) m.style.width = (n / total) * 100 + '%'
    if (d) d.textContent = n
    const cs = document.querySelectorAll('.case')
    cs.forEach((c, i) => { const k = Math.floor((n / total) * cs.length); c.dataset.s = i < k ? 'pass' : i === k ? 'running' : 'queued'; if (i < k) c.querySelector('.cs').innerHTML = ui.check })
    if (n >= total) { clearInterval(timer); setTimeout(() => setRun(mode === 'examples' ? 'passed' : 'done'), 260) }
  }, mode === 'examples' ? 320 : 55)
}
function openPal(on) {
  S.pal = on
  const root = document.getElementById('palroot')
  if (!on) { root.innerHTML = ''; return }
  S.palq = ''; S.sel = 0
  root.innerHTML = palette()
  document.getElementById('palq').focus()
}
document.addEventListener('click', (e) => {
  if (e.target.classList && e.target.classList.contains('pal') && !e.target.classList.contains('welcome')) return openPal(false)
  const a = e.target.closest('a')
  if (a) {
    if (a.classList.contains('palr')) openPal(false)
    if (a.classList.contains('row') || a.classList.contains('resume') || a.classList.contains('palr')) { Object.assign(S, { run: 'idle', pane: 'problem', hint: 0, hintUsed: false, revealed: false, revealedEarly: false, confirm: false, ptab: 'desc' }) }
    if (a.dataset.next !== undefined) S.run = 'idle'
    return
  }
  const b = e.target.closest('button')
  if (!b) return
  if (b.id === 'cmdk') openPal(true)
  else if (b.id === 'theme') toggleTheme(b)
  else if (b.dataset.pick) {
    S.lang = b.dataset.pick
    try { localStorage.setItem('kc-lang', S.lang) } catch {}
    const box = document.querySelector('.welcome')
    box.classList.add('closing')
    setTimeout(() => { document.getElementById('palroot').innerHTML = ''; render() }, 220)
  }
  else if (b.dataset.layout) {
    if (b.dataset.layout === S.layout) return
    const swap = () => { S.layout = b.dataset.layout; document.body.dataset.layout = S.layout; for (const x of b.parentNode.children) x.setAttribute('aria-checked', x.dataset.layout === S.layout) }
    // Each card glides from its old spot to its new one (FLIP), so the switch never jumps.
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return swap()
    const els = [...document.querySelectorAll('.row,.grp h2')]
    const first = new Map(els.map((e) => [e, e.getBoundingClientRect()]))
    swap()
    for (const e of els) {
      const a = first.get(e), r = e.getBoundingClientRect()
      if (a.top > innerHeight * 1.5 && r.top > innerHeight * 1.5) continue
      e.animate([{ transform: `translate(${a.left - r.left}px,${a.top - r.top}px)`, opacity: 0.4 }, { transform: 'none', opacity: 1 }], { duration: 480, easing: 'cubic-bezier(.2,.8,.2,1)' })
    }
  }
  else if (b.dataset.diff !== undefined) { S.diff = b.dataset.diff; render() }
  else if (b.dataset.lang) {
    if (b.closest('.wacts')) { S.run = 'idle'; S.pane = 'code' } S.lang = b.dataset.lang; render() }
  else if (b.dataset.style !== undefined) for (const x of b.parentNode.children) x.setAttribute('aria-checked', x === b)
  else if (b.dataset.pane) { S.pane = b.dataset.pane; document.querySelector('.ws').dataset.pane = S.pane; for (const x of b.parentNode.children) x.setAttribute('aria-selected', x === b) }
  else if (b.id === 'run') go('examples')
  else if (b.id === 'submit') go('submit')
  else if (b.id === 'stop') { clearInterval(timer); setRun('idle') }
  else if (b.id === 'reset') { clearInterval(timer); Object.assign(S, { run: 'idle', hint: 0, hintUsed: false, revealed: false, revealedEarly: false, confirm: false, ptab: 'desc' }); render() }
  else if (b.id === 'hint') { S.hint++; S.hintUsed = true; render() }
  else if (b.dataset.ptab) { S.ptab = b.dataset.ptab; S.confirm = false; render() }
  else if (b.id === 'askreveal') { S.confirm = true; render() }
  else if (b.id === 'notyet') { S.confirm = false; render() }
  else if (b.id === 'reveal') { S.revealed = true; if (S.run !== 'done') S.revealedEarly = true; render() }
  else if (b.id === 'compare') { S.ptab = 'sol'; S.revealed = true; S.pane = 'problem'; render() }
  else if (b.id === 'clear') { S.q = ''; S.diff = ''; render() }
})
document.addEventListener('input', (e) => {
  if (e.target.id === 'q') {
    S.q = e.target.value
    const pos = e.target.selectionStart
    render()
    const q = document.getElementById('q'); q.focus(); q.setSelectionRange(pos, pos)
  } else if (e.target.id === 'palq') {
    S.palq = e.target.value; S.sel = 0
    const v = S.palq
    document.getElementById('palroot').innerHTML = palette()
    const q = document.getElementById('palq'); q.focus(); q.value = v
  }
})
document.addEventListener('keydown', (e) => {
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); openPal(!S.pal); return }
  if (!S.pal) return
  if (e.key === 'Escape') openPal(false)
  const rows = document.querySelectorAll('.palr')
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
    e.preventDefault()
    S.sel = (S.sel + (e.key === 'ArrowDown' ? 1 : -1) + rows.length) % rows.length
    rows.forEach((r, i) => r.classList.toggle('sel', i === S.sel))
    rows[S.sel].scrollIntoView({ block: 'nearest' })
  }
  if (e.key === 'Enter' && rows[S.sel]) { rows[S.sel].click() }
})
// Pointer spotlight: rows expose the cursor position for directions that light up under it.
document.addEventListener('pointermove', (e) => {
  const r = e.target.closest && e.target.closest('.row,.resume')
  if (!r) return
  const b = r.getBoundingClientRect()
  r.style.setProperty('--mx', e.clientX - b.left + 'px')
  r.style.setProperty('--my', e.clientY - b.top + 'px')
})
// Theme switch: a circular reveal from the button where the browser supports view transitions.
function toggleTheme(btn) {
  const next = root.dataset.theme === 'dark' ? 'light' : 'dark'
  const apply = () => { root.dataset.theme = next; try { localStorage.setItem('kc-theme', next) } catch {} }
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches
  if (!document.startViewTransition || still) return apply()
  const r = btn.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2
  const end = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y))
  document.startViewTransition(apply).ready.then(() => {
    root.animate({ clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(${end}px at ${x}px ${y}px)`] }, { duration: 520, easing: 'cubic-bezier(.2,.8,.2,1)', pseudoElement: '::view-transition-new(root)' })
  })
}
window.addEventListener('hashchange', render)
render()
}
