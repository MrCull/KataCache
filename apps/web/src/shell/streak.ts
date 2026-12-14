/** The day streak shown in the top bar and on the progress page. */
import { ref } from 'vue'
import { allPassDays, localDay } from '../storage/db.ts'
import { streak } from '../workspace/streak.ts'

export const dayStreak = ref(0)

/** Reads the pass days again: on load, after a pass, and when the learner comes back to the tab. */
export async function refreshStreak(): Promise<void> {
  dayStreak.value = streak(await allPassDays(), localDay(new Date()))
}
