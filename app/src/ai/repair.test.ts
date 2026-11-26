import { beforeEach, describe, expect, it, vi } from 'vitest'
import { generateContent, getGenerativeModel, reply } from './mock'

vi.mock('firebase/ai', async (orig) => ({ ...(await orig<typeof import('firebase/ai')>()), getGenerativeModel }))
vi.mock('@/firebase', () => ({ ai: {}, getSetting: (k: string) => (k === 'cloud_model' ? 'test-model' : `${k} text`) }))
import { repairLatex } from './repair'

beforeEach(() => {
  generateContent.mockReset()
  getGenerativeModel.mockClear()
})

describe('repairLatex', () => {
  it('fixes on device and keeps surrounding text and delimiters', async () => {
    reply('\\frac{1}{2}')
    expect(await repairLatex('Half is $\\frac{1}{2$ ok', 'Expected }')).toEqual({ text: 'Half is $\\frac{1}{2}$ ok', source: 'device' })
    expect(generateContent).toHaveBeenCalledTimes(1)
  })
  it('falls back to one cloud call when the device fix still fails', async () => {
    reply('\\frac{1}{2')
    reply('\\frac{1}{2}', 'in_cloud')
    expect(await repairLatex('$\\frac{1}{2$', 'e')).toEqual({ text: '$\\frac{1}{2}$', source: 'cloud' })
    expect(generateContent).toHaveBeenCalledTimes(2)
    expect(getGenerativeModel.mock.calls[1][1]).toMatchObject({ mode: 'only_in_cloud' })
  })
  it('returns null when both fail', async () => {
    reply('\\frac{1}{2')
    reply('\\frac{1}{2', 'in_cloud')
    expect(await repairLatex('$\\frac{1}{2$', 'e')).toBeNull()
  })
  it('uses the cloud when the device call throws', async () => {
    generateContent.mockRejectedValueOnce(new Error('no nano'))
    reply('\\frac{1}{2}', 'in_cloud')
    expect(await repairLatex('$\\frac{1}{2$', 'e')).toEqual({ text: '$\\frac{1}{2}$', source: 'cloud' })
  })
})
