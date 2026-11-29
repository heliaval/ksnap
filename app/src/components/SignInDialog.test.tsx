import { useState } from 'react'
import { describe, it, expect, vi, afterEach } from 'vitest'
import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/react'
import SignInDialog, { type AuthActions } from './SignInDialog'

const setup = (over: Partial<AuthActions> = {}) => {
  const actions = {
    google: vi.fn().mockResolvedValue(undefined),
    signIn: vi.fn().mockResolvedValue(undefined),
    signUp: vi.fn().mockResolvedValue(undefined),
    reset: vi.fn().mockResolvedValue(undefined),
    ...over,
  }
  const onOpenChange = vi.fn()
  render(<SignInDialog open onOpenChange={onOpenChange} actions={actions} />)
  return { actions, onOpenChange }
}
const type = (label: string, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } })
const submit = (name = 'Sign in') => fireEvent.click(screen.getByRole('button', { name }))

afterEach(cleanup)

describe('SignInDialog', () => {
  it('labels the dialog and fields', () => {
    setup()
    expect(screen.getByRole('dialog', { name: 'Sign in to kSnap' })).toBeTruthy()
    expect(screen.getByLabelText('Email').getAttribute('autocomplete')).toBe('email')
    expect(screen.getByLabelText('Password').getAttribute('autocomplete')).toBe('current-password')
  })

  it('signs in with trimmed email', async () => {
    const { actions } = setup()
    type('Email', '  a@b.co ')
    type('Password', 'secret1')
    submit()
    await waitFor(() => expect(actions.signIn).toHaveBeenCalledWith('a@b.co', 'secret1'))
  })

  it('submits once while pending', () => {
    const { actions } = setup({ signIn: vi.fn(() => new Promise<void>(() => {})) })
    type('Email', 'a@b.co')
    type('Password', 'secret1')
    const form = screen.getByLabelText('Email').closest('form')!
    fireEvent.submit(form)
    fireEvent.submit(form)
    expect(actions.signIn).toHaveBeenCalledTimes(1)
  })

  it('create account mode', async () => {
    const { actions } = setup()
    fireEvent.click(screen.getByRole('button', { name: 'Create an account' }))
    expect(screen.getByRole('dialog', { name: 'Create your kSnap account' })).toBeTruthy()
    expect(screen.getByLabelText('Password').getAttribute('autocomplete')).toBe('new-password')
    type('Email', 'a@b.co')
    type('Password', 'secret1')
    submit('Create account')
    await waitFor(() => expect(actions.signUp).toHaveBeenCalledWith('a@b.co', 'secret1'))
  })

  it('keeps email and clears message on mode switch', async () => {
    setup({ signIn: vi.fn().mockRejectedValue({ code: 'auth/wrong-password' }) })
    type('Email', 'a@b.co')
    type('Password', 'secret1')
    submit()
    await screen.findByRole('alert')
    fireEvent.click(screen.getByRole('button', { name: 'Create an account' }))
    expect((screen.getByLabelText('Email') as HTMLInputElement).value).toBe('a@b.co')
    expect(screen.queryByRole('alert')).toBeNull()
  })

  it('shows the plain message', async () => {
    setup({ signIn: vi.fn().mockRejectedValue({ code: 'auth/operation-not-allowed' }) })
    type('Email', 'a@b.co')
    type('Password', 'secret1')
    submit()
    expect((await screen.findByRole('alert')).textContent).toBe("Email sign-in isn't available yet. Use Google for now.")
  })

  it('tells the user a popup was blocked', async () => {
    setup({ google: vi.fn().mockRejectedValue({ code: 'auth/popup-blocked' }) })
    fireEvent.click(screen.getByRole('button', { name: 'Continue with Google' }))
    expect((await screen.findByRole('alert')).textContent).toContain('blocked the Google window')
  })

  it('stays quiet when the popup is closed', async () => {
    const { actions } = setup({ google: vi.fn().mockRejectedValue({ code: 'auth/popup-closed-by-user' }) })
    fireEvent.click(screen.getByRole('button', { name: 'Continue with Google' }))
    await waitFor(() => expect(actions.google).toHaveBeenCalled())
    await waitFor(() => expect((screen.getByRole('button', { name: 'Continue with Google' }) as HTMLButtonElement).disabled).toBe(false))
    expect(screen.queryByRole('alert')).toBeNull()
    expect(screen.getByRole('dialog')).toBeTruthy()
  })

  it('reset needs an email', () => {
    const { actions } = setup()
    fireEvent.click(screen.getByRole('button', { name: 'Forgot password?' }))
    expect(screen.getByRole('alert').textContent).toBe('Enter your email first, then tap Forgot password.')
    expect(actions.reset).not.toHaveBeenCalled()
  })

  it.each([
    ['resolves', () => vi.fn().mockResolvedValue(undefined)],
    ['rejects user-not-found', () => vi.fn().mockRejectedValue({ code: 'auth/user-not-found' })],
  ])('reset reply is the same either way (%s)', async (_n, mk) => {
    const { actions } = setup({ reset: mk() })
    type('Email', 'a@b.co')
    fireEvent.click(screen.getByRole('button', { name: 'Forgot password?' }))
    expect((await screen.findByRole('alert')).textContent).toBe('If that email has an account, a reset link is on its way.')
    expect(actions.reset).toHaveBeenCalledWith('a@b.co')
  })

  it('Escape closes', () => {
    const { onOpenChange } = setup()
    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' })
    expect(onOpenChange.mock.calls[0][0]).toBe(false)
  })

  it('resets when it closes', async () => {
    const actions = { google: vi.fn(), signIn: vi.fn().mockRejectedValue({ code: 'auth/wrong-password' }), signUp: vi.fn(), reset: vi.fn() }
    const Host = () => {
      const [open, setOpen] = useState(true)
      return (
        <>
          <button onClick={() => setOpen(true)}>reopen</button>
          <SignInDialog open={open} onOpenChange={setOpen} actions={actions} />
        </>
      )
    }
    render(<Host />)
    type('Email', 'a@b.co')
    type('Password', 'secret1')
    submit()
    await screen.findByRole('alert')
    fireEvent.click(screen.getByRole('button', { name: 'Create an account' }))
    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' })
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    fireEvent.click(screen.getByText('reopen'))
    expect((await screen.findByRole('dialog', { name: 'Sign in to kSnap' })) && true).toBe(true)
    expect((screen.getByLabelText('Email') as HTMLInputElement).value).toBe('')
    expect((screen.getByLabelText('Password') as HTMLInputElement).value).toBe('')
    expect(screen.queryByRole('alert')).toBeNull()
  })

  it('disables Forgot password while pending', () => {
    setup({ signIn: vi.fn(() => new Promise<void>(() => {})) })
    type('Email', 'a@b.co')
    type('Password', 'secret1')
    fireEvent.submit(screen.getByLabelText('Email').closest('form')!)
    expect((screen.getByRole('button', { name: 'Forgot password?' }) as HTMLButtonElement).disabled).toBe(true)
  })

  it('puts the message above the submit button', async () => {
    setup({ signIn: vi.fn().mockRejectedValue({ code: 'auth/wrong-password' }) })
    type('Email', 'a@b.co')
    type('Password', 'secret1')
    submit()
    const alert = await screen.findByRole('alert')
    const btn = screen.getAllByRole('button', { name: 'Sign in' }).find((b) => (b as HTMLButtonElement).type === 'submit')!
    expect(alert.compareDocumentPosition(btn) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  })
})
