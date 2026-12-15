/** GA4 measurement ids look like `G-ABC123XYZ`. Anything else is refused, so nothing odd reaches the page. */
export function parseMeasurementId(raw: string | undefined): string | undefined {
  const id = raw?.trim()
  if (!id) return undefined
  if (!/^G-[A-Z0-9]{4,20}$/.test(id)) throw new Error('GA_MEASUREMENT_ID must look like G-XXXXXXXXXX')
  return id
}
