/**
 * The scaling note (docs/decisions/2026-12-17-scaling-note.md): when a
 * challenge's statement asks for a complexity, two of its cases are the same
 * kind of input at two sizes. The JavaScript runner counts steps for each (see
 * STEP_SIZE in js-exec). If the work grows clearly faster than the goal
 * predicts, the learner gets a note. It never changes a verdict or the score.
 *
 * Built-ins and spread aren't counted, so a count can miss work but never
 * invents it: the note can stay silent about a slow solution, but it can't
 * wrongly call a fast one slow. It errs further towards silence by needing a
 * minimum count on the large case and a wide margin over the goal.
 */

export const SCALING_GOALS = ['log n', 'n', 'n log n', 'n^2'] as const
export type ScalingGoal = (typeof SCALING_GOALS)[number]

/** One of the two sizes: a case in cases.json and the input size `n` it has. */
export type ScalingCase = { case: string; n: number }
export type Scaling = { goal: ScalingGoal; small: ScalingCase; large: ScalingCase }

/** Below this many steps on the large case (about 200,000 loop iterations or calls), say nothing. */
export const MIN_LARGE_STEPS = 20
/** Say something only when the work grew more than this many times what the goal predicts. */
export const MARGIN = 2.5
/** The large case's `n` must be at least this many times the small one's, so the sizes are far enough apart to tell. */
export const MIN_SIZE_RATIO = 4

export type ScalingNote = {
  goal: ScalingGoal
  /** How many times bigger the large input is. */
  inputGrowth: number
  /** How many times more steps the large case took. */
  workGrowth: number
  /** How many times more work the goal predicts. */
  goalGrowth: number
  /** The power of n the measurement is closest to (2 for n²), when it's clearly one; otherwise null. */
  power: number | null
}

const cost: Record<ScalingGoal, (n: number) => number> = {
  'log n': (n) => Math.log2(n),
  n: (n) => n,
  'n log n': (n) => n * Math.log2(n),
  'n^2': (n) => n * n,
}

/** How many times more work the goal allows going from the small size to the large one. */
export function goalGrowth(scaling: Scaling): number {
  return cost[scaling.goal](scaling.large.n) / cost[scaling.goal](scaling.small.n)
}

/**
 * The note for one run, or null when there's nothing reliable to say: either
 * case failed or has no step count (C#), the large case did too little work to
 * measure, or the work grew within the margin.
 */
export function scalingNote(
  scaling: Scaling | undefined,
  cases: readonly { caseId: string; verdict: string; steps?: number }[],
): ScalingNote | null {
  if (!scaling) return null
  const small = cases.find((c) => c.caseId === scaling.small.case)
  const large = cases.find((c) => c.caseId === scaling.large.case)
  if (small?.verdict !== 'passed' || large?.verdict !== 'passed') return null
  if (small.steps === undefined || large.steps === undefined) return null
  if (large.steps < MIN_LARGE_STEPS) return null
  // A small case under one step still did some work: counting it as one keeps the growth an underestimate.
  const workGrowth = large.steps / Math.max(small.steps, 1)
  const expected = goalGrowth(scaling)
  if (workGrowth <= MARGIN * expected) return null
  const inputGrowth = scaling.large.n / scaling.small.n
  const exponent = Math.log(workGrowth) / Math.log(inputGrowth)
  const nearest = Math.round(exponent)
  return {
    goal: scaling.goal,
    inputGrowth,
    workGrowth,
    goalGrowth: expected,
    power: nearest >= 2 && nearest <= 4 && Math.abs(exponent - nearest) <= 0.3 ? nearest : null,
  }
}

const SUPERSCRIPT = ['⁰', '¹', '²', '³', '⁴']

/** A goal as statements write it: n², n log n. */
export function formatGoal(goal: ScalingGoal): string {
  return goal.replace('^2', '²')
}

/** The note as the learner reads it. */
export function scalingMessage(note: ScalingNote): string {
  const times = (x: number) => `${x < 10 ? Math.round(x * 10) / 10 : Math.round(x)}×`
  const like = note.power === null ? '' : `, which is how n${SUPERSCRIPT[note.power]} grows`
  return (
    `Your solution's work grew about ${times(note.workGrowth)} when the input grew ${times(note.inputGrowth)}${like}. ` +
    `The goal is O(${formatGoal(note.goal)}), which allows about ${times(note.goalGrowth)}. ` +
    `This note doesn't change your score.`
  )
}
