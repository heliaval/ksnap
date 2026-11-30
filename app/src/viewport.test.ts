/// <reference types="node" />
import { readFileSync } from 'node:fs'
import { expect, test } from 'vitest'

// vitest runs from app/, and ?raw returns '' for CSS under vitest, so read the files directly.
const html = readFileSync('index.html', 'utf8')
const css = readFileSync('src/index.css', 'utf8')
const background = css.match(/--background:\s*(#[0-9a-f]+)/i)?.[1]

test('Safari bars and the overscroll area use the paper colour, in light mode', () => {
  expect(html).toContain(`<meta name="theme-color" content="${background}" />`)
  expect(html).toContain('<meta name="color-scheme" content="light" />')
  expect(css).toMatch(/html\s*\{[^}]*color-scheme:\s*light/)
  expect(css).toMatch(/html\s*\{[^}]*bg-background/)
})

test('the page reaches under the notch and pads its content clear of it', () => {
  expect(html).toContain('viewport-fit=cover')
  expect(css).toContain('padding-left: env(safe-area-inset-left)')
  expect(css).toContain('padding-right: env(safe-area-inset-right)')
  expect(css).toMatch(/scroll-padding-bottom:\s*calc\([^)]*env\(safe-area-inset-bottom\)\)/)
})
