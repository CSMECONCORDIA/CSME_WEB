'use server'
import { Resend } from 'resend'
import { verifyTurnstile } from '@/lib/turnstile'
const resend = new Resend(process.env.RESEND_API_KEY)

// Must match the <option> values in ContactForm.tsx.
const SUBJECTS: Record<string, string> = {
  membership: 'Membership Inquiry',
  projects: 'Project Information',
  events: 'Events & Workshops',
  sponsorship: 'Sponsorship Opportunities',
  collaboration: 'Collaboration Proposal',
  other: 'Other',
}

const MAX_NAME = 100
const MAX_EMAIL = 254
const MAX_MESSAGE = 5000

// Throwaway inbox services. Not complete, but stops the common ones.
const DISPOSABLE_DOMAINS = [
  'guerrillamail.com', 'guerrillamailblock.com', 'guerrillamail.net', 'guerrillamail.org',
  'guerrillamail.biz', 'guerrillamail.de', 'grr.la', 'sharklasers.com', 'pokemail.net', 'spam4.me',
  'mailinator.com', '10minutemail.com', 'temp-mail.org', 'tempmail.com', 'yopmail.com',
  'trashmail.com', 'dispostable.com', 'getnada.com', 'maildrop.cc', 'throwawaymail.com',
]

const text = (formData: FormData, key: string) => {
  const value = formData.get(key)
  return typeof value === 'string' ? value.trim() : ''
}

export async function sendContactEmail(formData: FormData) {
  // Hidden field that people never see. Bots that fill every field get a fake success.
  if (text(formData, 'website')) return { success: true }

  // Every message must pass the Turnstile check before anything reaches Resend.
  const check = await verifyTurnstile(text(formData, 'cf-turnstile-response'))
  if (check === 'failed') {
    return { success: false, error: 'The human check failed or expired. Please try again.' }
  }
  if (check === 'not-configured') {
    if (process.env.NODE_ENV === 'production') {
      // Fail closed on the live site, so a missing key can't silently remove the protection.
      console.error('TURNSTILE_SECRET_KEY is not set; contact form is disabled.')
      return { success: false, error: 'The contact form is temporarily unavailable. Please email us directly.' }
    }
    console.warn('TURNSTILE_SECRET_KEY is not set; skipping the human check (development only).')
  }

  // Line breaks are removed from the fields that go into the email's subject line.
  const name = text(formData, 'name').replace(/[\r\n]+/g, ' ')
  const email = text(formData, 'email')
  const subjectKey = text(formData, 'subject')
  const message = text(formData, 'message')

  if (!name || !email || !subjectKey || !message) {
    return { success: false, error: 'All fields are required.' }
  }

  const subject = SUBJECTS[subjectKey]
  if (!subject) {
    return { success: false, error: 'Please choose a subject from the list.' }
  }

  if (name.length > MAX_NAME || email.length > MAX_EMAIL || message.length > MAX_MESSAGE) {
    return { success: false, error: `Please keep your message under ${MAX_MESSAGE} characters.` }
  }

  // Requires a real-looking domain with letters at the end (rejects "x@y.invalid1").
  const emailRegex = /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i
  const domain = email.split('@')[1]?.toLowerCase() ?? ''
  if (!emailRegex.test(email) || domain.endsWith('.invalid') || domain.endsWith('.test') || domain.endsWith('.example')) {
    return { success: false, error: 'Please enter a valid email address.' }
  }
  if (DISPOSABLE_DOMAINS.some((d) => domain === d || domain.endsWith(`.${d}`))) {
    return { success: false, error: 'Please use a permanent email address so we can reply.' }
  }

  try {
    const { error } = await resend.emails.send({
      from: 'CSME Website <onboarding@resend.dev>',
      to: ['it.csme@ecaconcordia.ca'],
      replyTo: email,
      subject: `[CSME Contact] ${subject} - from ${name}`,
      text: `Name: ${name}\nEmail: ${email}\nSubject: ${subject}\n\nMessage:\n${message}\n`,
    })
    if (error) {
      // Details stay in the server logs; visitors only get a generic message.
      console.error('Resend error:', JSON.stringify(error, null, 2))
      return { success: false, error: 'Failed to send message. Please try again later.' }
    }

    return { success: true }
  } catch (error) {
    console.error('Error sending contact email:', error)
    return { success: false, error: 'Failed to send message. Please try again later.' }
  }
}
