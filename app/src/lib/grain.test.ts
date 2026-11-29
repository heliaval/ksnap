import { describe, expect, it } from 'vitest'
import { grainUrl } from './grain'

describe('grainUrl', () => {
  it('falls back to an inline svg noise tile when no texture file exists', () => {
    expect(grainUrl()).toMatch(/^data:image\/svg\+xml,/)
  })
})
