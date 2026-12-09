import { describe, expect, it } from 'vitest'
import { isOwnEvidencePath, newEvidencePath } from './evidence'

const me = '11111111-2222-3333-4444-555555555555'
const other = '99999999-8888-7777-6666-555555555555'
const obj = '0f8fad5b-d9cb-469f-a165-70867728950e'

describe('isOwnEvidencePath', () => {
  it.each(['png', 'jpg', 'jpeg', 'webp', 'heic'])('accepts an object in own folder (.%s)', (ext) => {
    expect(isOwnEvidencePath(`${me}/${obj}.${ext}`, me)).toBe(true)
  })
  it("rejects a path in another user's folder", () => {
    expect(isOwnEvidencePath(`${other}/${obj}.png`, me)).toBe(false)
  })
  it.each([
    ['no folder', `${obj}.png`],
    ['nested folder', `${me}/x/${obj}.png`],
    ['traversal', `${me}/../${other}/${obj}.png`],
    ['bad extension', `${me}/${obj}.pdf`],
    ['short name', `${me}/abc.png`],
    ['uppercase hex', `${me}/${obj.toUpperCase()}.png`],
    ['trailing text', `${me}/${obj}.png.exe`],
    ['empty', ''],
  ])('rejects %s', (_label, path) => {
    expect(isOwnEvidencePath(path, me)).toBe(false)
  })
  it('rejects non-strings', () => {
    expect(isOwnEvidencePath(null, me)).toBe(false)
    expect(isOwnEvidencePath(undefined, me)).toBe(false)
  })
})

describe('newEvidencePath', () => {
  it('builds a path the validator accepts', () => {
    const path = newEvidencePath(me, 'image/jpeg')
    expect(path).toMatch(new RegExp(`^${me}/[0-9a-f-]{36}\\.jpg$`))
    expect(isOwnEvidencePath(path, me)).toBe(true)
  })
})
