import { describe, expect, it } from 'vitest'
import { DOC_TYPES } from '@/lib/doctype'
import { PAPER_COLORS, RULINGS } from '@/lib/paper'
import { FIELD_PROMPT, GROUP_PROMPT, READ_PROMPT, READ_SCHEMA, REPAIR_PROMPT, SEARCH_PROMPT, TITLE_PROMPT } from './prompts'

describe('prompts', () => {
  it('READ_PROMPT asks for a verbatim read of any document', () => {
    expect(READ_PROMPT).toMatch(/verbatim|exactly/)
    expect(READ_PROMPT).toContain('never correct')
    for (const w of ['printed', 'handwritten', 'cursive', 'receipts']) expect(READ_PROMPT).toContain(w)
    expect(READ_PROMPT.toLowerCase()).not.toContain('student')
  })
  it('READ_PROMPT keeps the previous text and appends the type and box sentence', () => {
    const previous =
      'Transcribe this document page exactly as written, in reading order: printed text and handwritten text. ' +
      'It can be any document: worksheet, notes, receipts, forms. ' +
      'For each line give kind = printed or handwritten. The handwriting may be cursive. ' +
      'Copy every word and number verbatim even if wrong, misspelled, or inconsistent; never correct, complete, total, or improve anything. ' +
      'Keep table rows (for example receipt items) as one line each, with columns separated by " | ". ' +
      'label is the item number or heading when there is one, else an empty string. ' +
      'Use LaTeX only for formulas, inside $...$.'
    expect(READ_PROMPT.startsWith(previous)).toBe(true)
    expect(READ_PROMPT.slice(previous.length)).toBe(
      ' Also give docType: sticky_note, receipt, homework (worksheets and homework), gift_card, ticket_or_pass, or other; and box: the outline of the paper, note or card in the photo as [ymin, xmin, ymax, xmax] scaled 0 to 1000.' +
        ' Also give quad: the four corners of that paper, note or card as [x1, y1, x2, y2, x3, y3, x4, y4] scaled 0 to 1000, x before y, in the order top-left, top-right, bottom-right, bottom-left as seen in the photo.' +
        ' Also give paperColor: the colour of the paper, note or card itself, not the ink (white, cream, yellow, pink, blue, green, orange, grey, kraft, or other); and ruling: lined, dotted, grid, or blank.',
    )
  })
  it('READ_SCHEMA has optional docType, box and quad', () => {
    const s = (READ_SCHEMA as unknown as { toJSON(): { properties: Record<string, { enum?: string[]; items?: { type: string } }>; required?: string[] } }).toJSON()
    expect(s.properties.docType.enum).toEqual([...DOC_TYPES])
    expect(s.properties.box.items?.type).toBe('integer')
    expect(s.properties.quad.items?.type).toBe('integer')
    expect(s.properties.paperColor.enum).toEqual([...PAPER_COLORS])
    expect(s.properties.ruling.enum).toEqual([...RULINGS])
    expect(s.required).toEqual(['lines']) // docType, box, quad, paperColor and ruling are optional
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
  it('FIELD_PROMPT has the keys placeholder, the unknown rule and never asks for a card number or PIN', () => {
    expect(FIELD_PROMPT).toBe('Then one line for each of these, with "unknown" when the text does not say: {keys}. Never include a card number or PIN.')
  })
})
