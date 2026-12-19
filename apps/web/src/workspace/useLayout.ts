import { computed, ref } from 'vue'
import { getSetting, setSetting } from '../storage/db.ts'

export const CODE_ZOOMS = [90, 100, 110, 120, 135, 150, 175, 200]

/** Wide screens: the problem column's share of the width (`problemShare` setting). */
export const PROBLEM_SHARE = { min: 0.36, max: 0.56, initial: 0.42 } as const
/** Wide screens: the editor's share of the height it splits with Results (docs/decisions/2026-12-16-results-beside-the-code.md). */
const EDITOR_SPLIT = { min: 0.15, max: 0.85 } as const

/**
 * The workspace's layout choices that persist between visits (column width, editor/results split,
 * line wrap), and the expanded results view, which doesn't. Saved values outside their range are ignored.
 */
export function useLayout(isQuery: () => boolean) {
  const problemShare = ref<number>(PROBLEM_SHARE.initial)
  const codeZoom = ref(100)
  void getSetting<number>('codeZoom').then((value) => {
    if (value !== undefined && CODE_ZOOMS.includes(value)) codeZoom.value = value
  }).catch(() => undefined)

  function setCodeZoom(value: number) {
    codeZoom.value = value
    void setSetting('codeZoom', value)
  }

  const wrapLines = ref(true)
  const savedSplit = ref<number>()
  const expanded = ref(false)

  void getSetting<number>('problemShare').then((value) => {
    if (typeof value === 'number' && value >= PROBLEM_SHARE.min && value <= PROBLEM_SHARE.max) problemShare.value = value
  }).catch(() => undefined)
  void getSetting<boolean>('wrapLines').then((value) => {
    if (typeof value === 'boolean') wrapLines.value = value
  }).catch(() => undefined)
  void getSetting<number>('editorSplit').then((v) => {
    if (typeof v === 'number' && v >= EDITOR_SPLIT.min && v <= EDITOR_SPLIT.max) savedSplit.value = v
  }).catch(() => undefined)

  // Query starters include a full method signature and a projection. Give them a little more height.
  const split = computed({
    get: () => savedSplit.value ?? (isQuery() ? 0.6 : 0.5),
    set: (value: number) => { savedSplit.value = value },
  })

  function toggleWrap() {
    wrapLines.value = !wrapLines.value
    void setSetting('wrapLines', wrapLines.value)
  }

  const expandLabel = computed(() => expanded.value ? 'Restore editor' : 'Expand test results')

  return {
    problemShare,
    saveProblemShare: (value: number) => void setSetting('problemShare', value),
    split,
    saveSplit: (value: number) => void setSetting('editorSplit', value),
    wrapLines,
    toggleWrap,
    codeZoom,
    setCodeZoom,
    expanded,
    expandLabel,
  }
}
