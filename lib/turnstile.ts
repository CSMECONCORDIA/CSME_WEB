// Server-side check of a Cloudflare Turnstile pass. Keep this file out of client code:
// it reads TURNSTILE_SECRET_KEY.

const VERIFY_URL = 'https://challenges.cloudflare.com/turnstile/v0/siteverify'

export type TurnstileResult = 'passed' | 'failed' | 'not-configured'

export async function verifyTurnstile(token: string): Promise<TurnstileResult> {
  const secret = process.env.TURNSTILE_SECRET_KEY
  if (!secret) return 'not-configured'
  if (!token) return 'failed'

  try {
    const res = await fetch(VERIFY_URL, {
      method: 'POST',
      body: new URLSearchParams({ secret, response: token }),
      cache: 'no-store',
      signal: AbortSignal.timeout(5000),
    })
    const data = (await res.json()) as { success?: boolean; 'error-codes'?: string[] }
    if (data.success) return 'passed'
    console.warn('Turnstile rejected a submission:', data['error-codes'])
    return 'failed'
  } catch (error) {
    // Cloudflare unreachable: refuse rather than let unchecked messages through.
    console.error('Turnstile verification error:', error)
    return 'failed'
  }
}
