export type LineKind = 'printed' | 'handwritten'
export type Fix = null | 'device' | 'cloud'
export interface Line { label: string; kind: LineKind; text: string; render: 'ok' | 'failed'; fix: Fix; edited: boolean }
export type DocType = 'sticky_note' | 'receipt' | 'homework' | 'gift_card' | 'ticket_or_pass' | 'other'
import type { PaperColor, Ruling } from './paper'
export type Box = [number, number, number, number]
export type Quad = [number, number, number, number, number, number, number, number]
export type PageStatus = 'reading' | 'done' | 'error'
export interface Page { id: string; index: number; status: PageStatus; error: string | null; lines: Line[]; model: string | null; readMs: number | null; groupSuggestion: null | { docId: string; title: string; pageNumber: number; source: 'device' | 'cloud' }; groupChecked?: boolean; docType?: DocType | null; box?: Box | null; quad?: Quad; paperColor?: PaperColor | null; ruling?: Ruling | null; labels?: string[]; fields?: Record<string, string>; fieldsFor?: DocType[]; createdAt?: Date | null }
export interface Doc { id: string; title: string; subject: string; titleUserSet: boolean; titleSource: 'device' | 'cloud' | 'user' | null; pageCount: number; tags: string[]; fileLabels?: string[]; labels?: string[]; searchText?: string; docTypeUser?: DocType | null; fields?: Record<string, string>; fieldsUserSet?: boolean; fieldsUserKeys?: string[]; paper?: { color?: PaperColor; ruling?: Ruling }; thumb?: string; thumbV?: number; docType?: DocType | null; updatedAt: Date }
