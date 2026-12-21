/** The day streak shown in the top bar and on the progress page. */
import { ref } from 'vue'
import { allPassDays, localDay } from '../storage/db.ts'
import { streak } from '../workspace/streak.ts'

export const dayStreak = ref(0)
/** Whether this browser holds a solve on any day, so there is progress worth backing up. */
export const hasSolved = ref(false)

/** Reads the pass days again: on load, after a pass, and when the learner comes back to the tab. */
export async function refreshStreak(): Promise<void> {
  const days = await allPassDays()
  hasSolved.value = days.length > 0
  dayStreak.value = streak(days, localDay(new Date()))
}
