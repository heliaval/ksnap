import { describe, expect, it } from 'vitest'
import { GROUP_PROMPT, READ_PROMPT, REPAIR_PROMPT, SEARCH_PROMPT, TITLE_PROMPT } from './prompts'

describe('prompts', () => {
  it('READ_PROMPT asks for a verbatim read of any document', () => {
    expect(READ_PROMPT).toMatch(/verbatim|exactly/)
    expect(READ_PROMPT).toContain('never correct')
    for (const w of ['printed', 'handwritten', 'cursive', 'receipts']) expect(READ_PROMPT).toContain(w)
    expect(READ_PROMPT.toLowerCase()).not.toContain('student')
  })
  it('REPAIR_PROMPT changes syntax only', () => {
    expect(REPAIR_PROMPT).toMatch(/syntax/)
    expect(REPAIR_PROMPT).toMatch(/every word and value/)
  })
  it('filing prompt asks for the three labelled lines', () => {
    for (const w of ['Title:', 'Type:', 'Tags:']) expect(TITLE_PROMPT).toContain(w)
    expect(TITLE_PROMPT).toContain('worksheet or homework')
  })
  it('group and search prompts carry their placeholders', () => {
    for (const w of ['{title}', '{tail}', '{head}']) expect(GROUP_PROMPT).toContain(w)
    for (const w of ['{today}', '{query}', '{docs}']) expect(SEARCH_PROMPT).toContain(w)
  })
})
