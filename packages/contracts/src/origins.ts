/**
 * Origin allow-lists shared by the runner (who may frame me?) and the build
 * scripts (what goes into CSP frame-ancestors?).
 *
 * An entry is either an exact origin (`https://kata-cache.com`) or a wildcard
 * host (`https://*.azurestaticapps.net`), where `*` matches one or more DNS
 * labels. Wildcards mirror CSP host-source semantics and are only intended for
 * PR preview builds.
 */

const ORIGIN_PATTERN = /^(https?):\/\/(\*\.)?([a-z0-9-]+(?:\.[a-z0-9-]+)*)(?::(\d{1,5}))?$/

export type OriginRule = {
  scheme: 'http' | 'https'
  wildcard: boolean
  host: string
  port: string | undefined
  source: string
}

export function parseOriginRule(entry: string): OriginRule {
  const trimmed = entry.trim().toLowerCase()
  const match = ORIGIN_PATTERN.exec(trimmed)
  if (!match) throw new Error(`Invalid origin rule: "${entry}"`)
  const [, scheme, star, host, port] = match
  if (star && (host ?? '').split('.').length < 2) {
    throw new Error(`Wildcard origin rule is too broad: "${entry}"`)
  }
  return {
    scheme: scheme as 'http' | 'https',
    wildcard: Boolean(star),
    host: host!,
    port,
    source: trimmed,
  }
}

export function parseOriginList(list: string): OriginRule[] {
  return list
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
    .map(parseOriginRule)
}

export function originMatches(origin: string, rules: readonly OriginRule[]): boolean {
  let url: URL
  try {
    url = new URL(origin)
  } catch {
    return false
  }
  // A serialised origin has no path, query, fragment or credentials.
  if (url.origin !== origin) return false
  const scheme = url.protocol.slice(0, -1)
  const host = url.hostname
  const port = url.port || undefined
  return rules.some((rule) => {
    if (rule.scheme !== scheme || rule.port !== port) return false
    if (!rule.wildcard) return host === rule.host
    return host.endsWith(`.${rule.host}`) && host.length > rule.host.length + 1
  })
}
