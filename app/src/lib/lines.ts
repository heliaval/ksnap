import { renderCheck } from './latex'
import type { Line, Page } from './types'

export class ReadParseError extends Error {}

export function parseReadResponse(json: string): Line[] {
  let data: { lines?: { label: unknown; kind: unknown; text: unknown }[] }
  try {
    data = JSON.parse(json)
  } catch (e) {
    throw new ReadParseError(`Reply was not valid JSON: ${e instanceof Error ? e.message : e}`)
  }
  if (!Array.isArray(data?.lines)) throw new ReadParseError('Reply had no "lines" list')
  return data.lines.map(({ label, kind, text }) => {
    if (typeof text !== 'string') throw new ReadParseError('A line had no text')
    return {
      label: String(label ?? ''),
      kind: kind === 'printed' ? 'printed' : 'handwritten',
      text,
      render: renderCheck(text).ok ? 'ok' : 'failed',
      fix: null,
      edited: false,
    }
  })
}

export function groupByLabel(lines: Line[]): { label: string; lines: Line[] }[] {
  const groups: { label: string; lines: Line[] }[] = []
  for (const line of lines) {
    const last = groups[groups.length - 1]
    if (last?.label === line.label) last.lines.push(line)
    else groups.push({ label: line.label, lines: [line] })
  }
  return groups
}

/** Pages that have text to put on a note. */
export const stickyPages = (pages: Page[]) => pages.filter((p) => p.status === 'done' && p.lines.length > 0)
