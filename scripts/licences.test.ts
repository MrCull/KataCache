import { describe, expect, it } from 'vitest'
import { JDK_REVISION, collectLicences } from './licences.ts'

describe('licences', () => {
  it('links the javac source at the exact OpenJDK revision and carries its GPL text', () => {
    const javac = collectLicences([]).find((e) => e.name.startsWith('OpenJDK javac'))
    expect(javac?.url).toBe(`https://github.com/openjdk/jdk/tree/${JDK_REVISION}`)
    expect(javac?.texts[0]?.text).toContain('"CLASSPATH" EXCEPTION TO THE GPL')
  })

  it('lists the bundled Java compiler package with its notice', () => {
    const java = collectLicences([]).find((e) => e.name === '@browserrun/java')
    expect(java?.texts.map((t) => t.file)).toEqual(['LICENSE', 'NOTICE.md'])
  })
})
