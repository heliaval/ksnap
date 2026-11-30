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

export const stickyLines: Line[] = [
  { label: '1', kind: 'handwritten', text: 'Call the dentist before Friday', render: 'ok', fix: null, edited: false },
  { label: '2', kind: 'handwritten', text: 'Buy stamps', render: 'ok', fix: null, edited: false },
  { label: '2', kind: 'handwritten', text: 'Ask for a pack of ten', render: 'ok', fix: null, edited: false },
  { label: '3', kind: 'handwritten', text: 'Return library books', render: 'ok', fix: null, edited: false },
]
export const stickyLines2: Line[] = [
  { label: '', kind: 'printed', text: 'Mom', render: 'ok', fix: null, edited: false },
  { label: '', kind: 'handwritten', text: 'Back by six. Soup is in the fridge.', render: 'ok', fix: null, edited: false },
]

export const giftCardLines: Line[] = [
  pr('', 'Greenway Market'),
  pr('', 'Gift card'),
  pr('', 'Balance $25.00'),
  pr('', 'Valid through Mar 2028'),
  pr('', 'Card 6006 4912 3456 7890'),
  pr('', 'PIN 4821'),
]
export const passLines: Line[] = [
  pr('', 'Harbor Line Ferry'),
  pr('', 'Day pass, one adult'),
  pr('', 'Sat Dec 6, 9:30 AM'),
  pr('', 'Deck B, seat 14'),
]

export const homeworkLines: Line[] = [
  pr('', 'Discrete mathematics, set 2. Write the truth table for each statement.'),
  pr('1', 'P implies Q, when P is false'), hw('1', 'always true'),
  pr('2', 'Q or not Q'), hw('2', 'a tautology'),
  pr('3', 'P and not P'), hw('3', 'always false'),
  pr('4', 'not (P and Q)'), hw('4', 'same as not P or not Q'),
  pr('5', 'P implies (Q and P)'), hw('5', '$P \\Rightarrow (Q \\land P)$'),
  pr('6', 'P if and only if Q'), hw('6', 'true when both match'),
  pr('7', 'Show that not (P or Q) equals not P and not Q'),
  pr('8', 'Give a counterexample to: if P then Q, so if Q then P'),
]

const page = (id: string, index: number, lines: Line[], extra: Partial<Page> = {}): Page =>
  ({ id, index, status: 'done', error: null, lines, model: 'cloud', readMs: 4200, groupSuggestion: null, ...extra })
const hoursAgo = (h: number) => new Date(Date.now() - h * 3600_000)

export const docs: Doc[] = [
  { id: 'chem', title: 'Intermolecular forces practice', subject: 'Chemistry worksheet', titleUserSet: false, titleSource: 'device', pageCount: 1, paper: { color: 'yellow', ruling: 'grid' }, tags: ['chemistry', 'worksheet', 'intermolecular forces'], thumb: "data:image/svg+xml;utf8,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 40 52'%3E%3Crect width='40' height='52' fill='%23f6f1e4'/%3E%3Cpath d='M5 10h30M5 16h30M5 22h22M5 28h30M5 34h18' stroke='%23556' stroke-width='1.5'/%3E%3C/svg%3E", updatedAt: hoursAgo(2) },
  { id: 'math', title: 'Truth tables and implication', subject: 'Discrete mathematics', titleUserSet: false, titleSource: 'cloud', pageCount: 1, tags: ['discrete math', 'logic', 'truth tables'], updatedAt: hoursAgo(26) },
  { id: 'receipt', title: 'Greenway Market receipt', subject: 'Receipt', titleUserSet: false, titleSource: 'device', pageCount: 1, tags: ['receipt', 'groceries', 'greenway market'], updatedAt: hoursAgo(75) },
  { id: 'pass', title: 'Harbor Line day pass', subject: 'Ticket', titleUserSet: false, titleSource: 'device', pageCount: 1, tags: ['ticket', 'ferry'], docTypeUser: 'ticket_or_pass', fields: { Event: 'Harbor Line day pass', Date: 'Dec 6', Time: '9:30 AM', Seat: 'B14' }, thumb: "data:image/svg+xml;utf8,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 40 52'%3E%3Crect width='40' height='52' fill='%23e8efe3'/%3E%3Crect x='4' y='6' width='32' height='40' rx='2' fill='%23fff' stroke='%23556'/%3E%3Cpath d='M8 14h24M8 20h16M8 26h24M8 32h12' stroke='%23556' stroke-width='1.5'/%3E%3C/svg%3E", updatedAt: hoursAgo(6) },
]

export const exampleQuery = 'receipts from last week over $30'
export const noMatchQuery = 'tax forms from 2019'

/** Sample search: the live app asks Gemini Nano on the laptop to match the question against filed titles, types and tags. */
export function searchFixture(q: string): { id: string; why: string }[] {
  return /receipt/i.test(q) ? [{ id: 'receipt', why: 'Receipt from Nov 22, total $36.01' }] : []
}

export const newDoc: Doc = { id: 'new', title: 'Page from Nov 26', subject: 'Chemistry worksheet', titleUserSet: false, titleSource: 'device', pageCount: 1, tags: ['chemistry', 'worksheet'], updatedAt: new Date(Date.now() - 600_000) }
/** Sample grouping: the live app asks Gemini Nano whether a new page continues an existing document. */
export const suggestion = { into: 'Intermolecular forces practice', pageNumber: 2 }

export interface Scenario { doc: Doc; pages: Page[]; photos: Record<string, string>; arrival?: Line[]; editing?: { page: number; line: number } }

const [chem, math, receipt] = docs
const reading = { status: 'reading', model: null, readMs: null, groupSuggestion: null } as const

export const scenarios: Record<string, Scenario> = {
  // the quad is made up for this sample photo
  done: { doc: chem, pages: [page('p1', 0, chemLines, { quad: [120, 90, 880, 140, 860, 930, 100, 880] })], photos: { p1: '/fixtures/chem.jpg' } },
  states: {
    doc: { ...chem, pageCount: 3 },
    pages: [
      page('p1', 0, chemLines),
      page('p2', 1, [], reading),
      page('p3', 2, [], { status: 'error', error: 'The reading service did not respond. Check the connection and try again.', model: null, readMs: null }),
    ],
    photos: { p1: '/fixtures/chem.jpg' },
    arrival: chemLines.slice(4, 9),
  },
  capture: {
    doc: { ...chem, pageCount: 2 },
    pages: [page('p1', 0, chemLines), page('p2', 1, [], reading)],
    photos: { p1: '/fixtures/chem.jpg' },
    arrival: chemLines.slice(8, 13),
  },
  math: { doc: math, pages: [page('p1', 0, mathLines)], photos: { p1: '/fixtures/IMG_9212.jpg' }, editing: { page: 0, line: 6 } },
  group: { doc: newDoc, pages: [page('p1', 0, chemLines.slice(4, 9))], photos: { p1: '/fixtures/chem.jpg' } },
  receipt: { doc: { ...receipt, fields: { Store: 'Greenway Market', Date: 'Nov 22', Total: '$36.01' } }, // the box is made up for this sample photo
    pages: [page('p1', 0, receiptLines, { model: 'cloud', docType: 'receipt', box: [80, 280, 940, 640] })], photos: { p1: '/fixtures/chem.jpg' } },
  homework: {
    doc: { id: 'homework', title: 'Truth tables, set 2', subject: 'Homework', titleUserSet: false, titleSource: 'device', pageCount: 1, tags: ['homework', 'logic', 'truth tables'], fields: { Subject: 'Discrete mathematics', Assignment: 'Set 2, truth tables' }, updatedAt: hoursAgo(3) },
    pages: [page('p1', 0, homeworkLines, { docType: 'homework' })],
    photos: { p1: '/fixtures/IMG_9212.jpg' },
  },
  giftcard: {
    doc: { id: 'giftcard', title: 'Greenway Market gift card', subject: 'Gift card', titleUserSet: false, titleSource: 'device', pageCount: 1, tags: ['gift card', 'groceries'], fields: { Store: 'Greenway Market', Balance: '$25.00', Expiry: 'Mar 2028' }, updatedAt: hoursAgo(4) },
    // the box is made up for this sample photo
    pages: [page('p1', 0, giftCardLines, { docType: 'gift_card', box: [300, 80, 560, 920] })],
    photos: { p1: '/fixtures/chem.jpg' },
  },
  pass: {
    doc: { id: 'pass', title: 'Harbor Line day pass', subject: 'Ticket', titleUserSet: false, titleSource: 'device', pageCount: 1, tags: ['ticket', 'ferry'], fields: { Event: 'Harbor Line day pass', Date: 'Dec 6', Time: '9:30 AM', Seat: 'B14' }, updatedAt: hoursAgo(6) },
    pages: [page('p1', 0, passLines, { docType: 'ticket_or_pass', box: [250, 60, 420, 940] })],
    photos: { p1: '/fixtures/chem.jpg' },
  },
  sticky: {
    doc: { id: 'sticky', title: 'Reminders for the week', subject: 'Sticky note', titleUserSet: false, titleSource: 'device', pageCount: 2, tags: ['reminders', 'errands', 'home'], docTypeUser: 'sticky_note', updatedAt: hoursAgo(5) },
    pages: [page('p1', 0, stickyLines), page('p2', 1, stickyLines2)],
    photos: { p1: '/fixtures/chem.jpg', p2: '/fixtures/chem.jpg' },
  },
}

export const scenarioForDoc = (id: string) => (id === 'math' ? 'math' : id === 'receipt' ? 'receipt' : 'done')

/** Wireframes show the account menu with no photo, so it renders the initials AB. */
export const stubAccount = { name: 'Albert B', email: 'albert@example.com', photoURL: null, onSignOut: () => {} }
