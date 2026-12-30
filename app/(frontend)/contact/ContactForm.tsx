'use client'

import { useState } from 'react'
import { sendContactEmail } from './actions'
import { Turnstile } from './Turnstile'

// Public by design; set at build time, so changing it needs a redeploy.
const TURNSTILE_SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY

export function ContactForm() {
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle')
  const [message, setMessage] = useState('')
  const [humanChecked, setHumanChecked] = useState(!TURNSTILE_SITE_KEY)
  const [turnstileReset, setTurnstileReset] = useState(0)

  async function handleSubmit(formData: FormData) {
    setStatus('loading')
    setMessage('')

    try {
      const result = await sendContactEmail(formData)

      if (result.success) {
        setStatus('success')
        setMessage('Thank you for your message! We\'ll get back to you soon.')
        // Reset form
        const form = document.getElementById('contact-form') as HTMLFormElement
        form?.reset()
      } else {
        setStatus('error')
        setMessage(result.error || 'Something went wrong. Please try again.')
      }
    } catch {
      setStatus('error')
      setMessage('Something went wrong. Please try again.')
    }
    // Each Turnstile pass works only once, so get a fresh one for the next message.
    if (TURNSTILE_SITE_KEY) setTurnstileReset((n) => n + 1)
  }

  return (
    <form id="contact-form" action={handleSubmit} className="space-y-6">
      {/* Bot trap: hidden from people, so only bots fill it in */}
      <div aria-hidden="true" className="absolute -left-[9999px] w-px h-px overflow-hidden">
        <label htmlFor="website">Leave this empty</label>
        <input type="text" id="website" name="website" tabIndex={-1} autoComplete="off" />
      </div>
      {/* Name */}
      <div>
        <label
          htmlFor="name"
          className="block text-sm font-medium text-slate-900 dark:text-slate-100 mb-2"
          style={{ fontFamily: 'var(--font-display)' }}
        >
          Full Name *
        </label>
        <input
          type="text"
          id="name"
          name="name"
          required
          maxLength={100}
          className="form-input"
          placeholder="Your name"
        />
      </div>

      {/* Email */}
      <div>
        <label
          htmlFor="email"
          className="block text-sm font-medium text-slate-900 dark:text-slate-100 mb-2"
          style={{ fontFamily: 'var(--font-display)' }}
        >
          Email Address *
        </label>
        <input
          type="email"
          id="email"
          name="email"
          required
          maxLength={254}
          className="form-input"
          placeholder="your.email@example.com"
        />
      </div>

      {/* Subject */}
      <div>
        <label
          htmlFor="subject"
          className="block text-sm font-medium text-slate-900 dark:text-slate-100 mb-2"
          style={{ fontFamily: 'var(--font-display)' }}
        >
          Subject *
        </label>
        <select
          id="subject"
          name="subject"
          required
          className="form-input"
        >
          <option value="">Select a subject</option>
          <option value="membership">Membership Inquiry</option>
          <option value="projects">Project Information</option>
          <option value="events">Events & Workshops</option>
          <option value="sponsorship">Sponsorship Opportunities</option>
          <option value="collaboration">Collaboration Proposal</option>
          <option value="other">Other</option>
        </select>
      </div>

      {/* Message */}
      <div>
        <label
          htmlFor="message"
          className="block text-sm font-medium text-slate-900 dark:text-slate-100 mb-2"
          style={{ fontFamily: 'var(--font-display)' }}
        >
          Message *
        </label>
        <textarea
          id="message"
          name="message"
          required
          maxLength={5000}
          rows={6}
          className="form-input form-textarea"
          placeholder="Tell us how we can help you..."
        />
      </div>

      {/* Human check */}
      {TURNSTILE_SITE_KEY && (
        <Turnstile siteKey={TURNSTILE_SITE_KEY} onReadyChange={setHumanChecked} resetKey={turnstileReset} />
      )}

      {/* Status Message */}
      {message && (
        <div
          className={`p-4 ${
            status === 'success'
              ? 'bg-green-50 text-green-800 border border-green-200'
              : 'bg-red-50 text-red-800 border border-red-200'
          }`}
        >
          {message}
        </div>
      )}

      {/* Submit Button */}
      <button
        type="submit"
        disabled={status === 'loading' || !humanChecked}
        className="btn-primary w-full justify-center disabled:opacity-50 disabled:cursor-not-allowed"
      >
        {status === 'loading' ? (
          <>
            <svg className="animate-spin h-5 w-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
            </svg>
            Sending...
          </>
        ) : (
          <>
            Send Message
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 5l7 7m0 0l-7 7m7-7H3" />
            </svg>
          </>
        )}
      </button>
    </form>
  )
}
