// SAMPLE DATA for the wireframes. The chemistry lines are a cloud transcription of a sample worksheet photo;
// the discrete-math lines are a sample; the receipt is invented. Nothing here is real user data.
import type { Doc, Line, Page } from '@/lib/types'

const L = (label: string, kind: Line['kind'], text: string, extra: Partial<Line> = {}): Line =>
  ({ label, kind, text, render: 'ok', fix: null, edited: false, ...extra })
const hw = (label: string, text: string, extra?: Partial<Line>) => L(label, 'handwritten', text, extra)
const pr = (label: string, text: string, extra?: Partial<Line>) => L(label, 'printed', text, extra)

export const chemLines: Line[] = [
  pr('15', 'Molecular shape also affects London dispersion forces...'),
  hw('15', 'the saturated molecule'),
  hw('', 'its straight shape lets molecules sit closer together'),
  hw('', 'resulting in more contact area'),
  hw('16', 'molecule A would have a higher boiling point because'),
  hw('', 'its shape allows for more contact between molecules : higher LDFs'),
  hw('17', 'the delocalized electrons in $\\pi$ bonds have more freedom'),
  hw('', 'to move and contribute to polarization'),
  hw('18a', 'only LDFs'),
  hw('18b', 'LDFs, dipole-dipole, hydrogen bonding'),
  hw('18c', 'LDFs, and ion-ion interactions'),
  hw('18d', 'LDFs, dipole-dipole hydrogen bonding'),
  hw('18e', 'ion-dipole interactions'),
  hw('19', '$\\mathrm{C_2H_6} < \\mathrm{C_3H_8} < \\mathrm{C_2H_5OH}$', { fix: 'device' }),
  hw('', 'ethane and propane only have London dispersion forces, while ethanol can also hydrogen bond'),
]

export const mathLines: Line[] = [
  pr('', 'Write the truth table for each statement.'),
  hw('1', 'if squares have 3 sides, then triangles have 4 sides'),
  hw('7', '$P \\Rightarrow (Q \\land P)$'),
  hw('7', '$\\begin{array}{cccc} P & Q & Q \\land P & P \\Rightarrow (Q \\land P) \\\\ T & T & T & T \\\\ T & F & F & F \\\\ F & T & F & T \\\\ F & F & F & T \\end{array}$'),
  hw('8', '$\\frac{1}{2$', { render: 'failed' }),
  hw('9', '$\\neg P \\lor Q$', { fix: 'device' }),
  hw('10', 'so the statement is true when P is false', { edited: true }),
]

export const receiptLines: Line[] = [
  pr('', 'Greenway Market'),
  pr('', 'Item | Qty | Price'),
  pr('', 'Bananas | 0.99 lb | 1.43'),
  pr('', 'Oat milk | 2 | 7.98'),
  pr('', 'Sourdough loaf | 1 | 5.49'),
  pr('', 'Cherry tomatoes | 1 | 3.29'),
  pr('', 'Olive oil | 1 | 11.99'),
  pr('', 'Dish soap | 1 | 3.79'),
  pr('', 'Subtotal |  | 33.97'),
  pr('', 'Tax |  | 2.04'),
  pr('', 'Total |  | 36.01'),
]

const page = (id: string, index: number, lines: Line[], extra: Partial<Page> = {}): Page =>
  ({ id, index, status: 'done', error: null, lines, model: 'cloud', readMs: 4200, ...extra })
const hoursAgo = (h: number) => new Date(Date.now() - h * 3600_000)

export const docs: Doc[] = [
  { id: 'chem', title: 'Intermolecular forces practice', subject: 'Chemistry worksheet', titleUserSet: false, titleSource: 'device', pageCount: 1, updatedAt: hoursAgo(2) },
  { id: 'math', title: 'Truth tables and implication', subject: 'Discrete mathematics', titleUserSet: false, titleSource: 'cloud', pageCount: 1, updatedAt: hoursAgo(26) },
  { id: 'receipt', title: 'Greenway Market receipt', subject: 'Receipt', titleUserSet: false, titleSource: 'device', pageCount: 1, updatedAt: hoursAgo(75) },
]

export interface Scenario { doc: Doc; pages: Page[]; photos: Record<string, string>; arrival?: Line[]; editing?: { page: number; line: number } }

const [chem, math, receipt] = docs
const reading = { status: 'reading', model: null, readMs: null } as const

export const scenarios: Record<string, Scenario> = {
  done: { doc: chem, pages: [page('p1', 1, chemLines)], photos: { p1: '/fixtures/chem.jpg' } },
  states: {
    doc: { ...chem, pageCount: 3 },
    pages: [
      page('p1', 1, chemLines),
      page('p2', 2, [], reading),
      page('p3', 3, [], { status: 'error', error: 'The reading service did not respond. Check the connection and try again.', model: null, readMs: null }),
    ],
    photos: { p1: '/fixtures/chem.jpg' },
    arrival: chemLines.slice(4, 9),
  },
  capture: {
    doc: { ...chem, pageCount: 2 },
    pages: [page('p1', 1, chemLines), page('p2', 2, [], reading)],
    photos: { p1: '/fixtures/chem.jpg' },
    arrival: chemLines.slice(8, 13),
  },
  math: { doc: math, pages: [page('p1', 1, mathLines)], photos: { p1: '/fixtures/IMG_9212.jpg' }, editing: { page: 0, line: 6 } },
  receipt: { doc: receipt, pages: [page('p1', 1, receiptLines)], photos: {} },
}

export const scenarioForDoc = (id: string) => (id === 'math' ? 'math' : id === 'receipt' ? 'receipt' : 'done')
