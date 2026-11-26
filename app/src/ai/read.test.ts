import { beforeEach, describe, expect, it, vi } from 'vitest'
import { generateContent, getGenerativeModel, reply } from './mock'

vi.mock('firebase/ai', async (orig) => ({ ...(await orig<typeof import('firebase/ai')>()), getGenerativeModel }))
vi.mock('@/firebase', () => ({ ai: {}, getSetting: (k: string) => (k === 'cloud_model' ? 'test-model' : `${k} text`) }))
import { readPage } from './read'

beforeEach(() => generateContent.mockReset())

describe('readPage', () => {
  it('parses the JSON reply and reports the model', async () => {
    reply(JSON.stringify({ lines: [{ label: '15', kind: 'handwritten', text: 'the saturated molecule' }] }), 'in_cloud')
    const r = await readPage('AAAA')
    expect(r.lines[0]).toMatchObject({ label: '15', kind: 'handwritten', text: 'the saturated molecule' })
    expect(r.model).toBe('test-model')
    expect(typeof r.ms).toBe('number')
    expect(getGenerativeModel.mock.calls.at(-1)![1]).toMatchObject({ mode: 'only_in_cloud', inCloudParams: { model: 'test-model', generationConfig: { responseMimeType: 'application/json' } } })
    expect(generateContent.mock.calls[0][0][1]).toEqual({ type: 'inlineData', inlineData: { mimeType: 'image/jpeg', data: 'AAAA' } })
  })
})
