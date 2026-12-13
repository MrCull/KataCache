/**
 * The function style toggle: switches the learner's entry point between the
 * styles its language offers (see `FUNCTION_STYLES` in @practice/judge), and
 * remembers the choice per language for the next starter.
 */
import { convertStyle, defaultStyle, FUNCTION_STYLES, starterFor, supportsStyle, type ChallengeMeta, type FunctionStyle, type Language } from '@practice/judge'
import { getSetting, setSetting } from '../storage/db.ts'

const settingKey = (language: Language) => `functionStyle:${language}`

export async function preferredStyle(language: Language): Promise<FunctionStyle> {
  try {
    const saved = await getSetting<unknown>(settingKey(language))
    return supportsStyle(language, saved) ? saved : defaultStyle(language)
  } catch {
    return defaultStyle(language)
  }
}

export function rememberStyle(language: Language, style: FunctionStyle): Promise<void> {
  return setSetting(settingKey(language), style).catch(() => undefined)
}

/**
 * The code rewritten in `to` style: the new starter if nothing has been
 * written yet, otherwise a conversion that keeps the code's meaning. When no
 * safe conversion exists, `confirmReplace` decides whether the code is
 * replaced by the starter; null means leave it alone.
 */
export function switchStyle(
  source: string,
  meta: ChallengeMeta,
  language: Language,
  to: FunctionStyle,
  confirmReplace: (message: string) => boolean,
): string | null {
  const untouched = source.trim() === '' || FUNCTION_STYLES[language].some(({ style }) => source.trim() === starterFor(meta, language, style).trim())
  if (untouched) return starterFor(meta, language, to)
  const converted = convertStyle(source, language, meta.entry.name, to)
  if (converted !== null) return converted
  const label = FUNCTION_STYLES[language].find((o) => o.style === to)?.label ?? to
  const why =
    language === 'csharp' && to === 'arrow'
      ? 'An expression-bodied method holds a single expression, so this code can’t be converted.'
      : 'This code can’t be converted automatically.'
  return confirmReplace(`${why} Replace it with the “${label}” starter? Your current code will be lost.`) ? starterFor(meta, language, to) : null
}
