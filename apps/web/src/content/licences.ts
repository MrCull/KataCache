/** One open-source package the site ships, as `licences.json` lists it (scripts/licences.ts). */
export type LicenceGroup = 'runs-code' | 'site'
export type LicenceEntry = { name: string; version: string; licence: string; url: string; group: LicenceGroup }

export async function loadLicences(): Promise<LicenceEntry[]> {
  const response = await fetch('/licences.json')
  if (!response.ok) throw new Error(`Couldn't load the licence list (${response.status}).`)
  const list = (await response.json()) as unknown
  if (!Array.isArray(list)) throw new Error('The licence list is malformed.')
  return list as LicenceEntry[]
}
