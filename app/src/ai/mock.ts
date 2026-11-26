import { vi } from 'vitest'

// Test helper: stands in for firebase/ai getGenerativeModel; reply() queues one generateContent response.
export const generateContent = vi.fn()
export const getGenerativeModel = vi.fn((_ai?: unknown, _params?: unknown) => ({ generateContent, initializeDeviceModel: vi.fn() }))
export const reply = (text: string, inferenceSource: 'on_device' | 'in_cloud' = 'on_device') =>
  generateContent.mockResolvedValueOnce({ response: { text: () => text, inferenceSource } })
