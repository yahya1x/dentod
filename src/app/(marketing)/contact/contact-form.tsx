'use client'

import { useState } from 'react'
import { submitContact } from './actions'

export function ContactForm() {
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle')
  const [errorMsg, setErrorMsg] = useState('')

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setStatus('loading')
    setErrorMsg('')

    const form = e.currentTarget
    const formData = new FormData(form)
    const result = await submitContact(formData)

    if ('error' in result) {
      setErrorMsg(result.error)
      setStatus('error')
    } else {
      setStatus('success')
      form.reset()
    }
  }

  if (status === 'success') {
    return (
      <div className="rounded-2xl border border-teal-200 bg-teal-50/50 p-8 text-center" style={{ boxShadow: '0 1px 3px 0 rgba(20,184,166,0.08)' }}>
        <h3 className="text-lg font-semibold text-slate-900">Thank you!</h3>
        <p className="mt-2 text-[14px] text-slate-500">We received your message and will get back to you within 24 hours.</p>
        <button
          onClick={() => setStatus('idle')}
          className="mt-4 text-[14px] font-semibold text-teal-600 hover:text-teal-700 transition-colors"
        >
          Send another message
        </button>
      </div>
    )
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {errorMsg && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-[13px] text-red-700">
          {errorMsg}
        </div>
      )}

      <div>
        <label htmlFor="name" className="block text-[13px] font-medium text-slate-700 mb-1.5">Name</label>
        <input
          id="name"
          name="name"
          type="text"
          required
          className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-[14px] text-slate-900 placeholder:text-slate-400 outline-none transition-all focus:border-teal-400 focus:ring-2 focus:ring-teal-100"
          placeholder="Your full name"
        />
      </div>

      <div>
        <label htmlFor="email" className="block text-[13px] font-medium text-slate-700 mb-1.5">Email</label>
        <input
          id="email"
          name="email"
          type="email"
          required
          className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-[14px] text-slate-900 placeholder:text-slate-400 outline-none transition-all focus:border-teal-400 focus:ring-2 focus:ring-teal-100"
          placeholder="you@example.com"
        />
      </div>

      <div>
        <label htmlFor="phone" className="block text-[13px] font-medium text-slate-700 mb-1.5">Phone Number</label>
        <input
          id="phone"
          name="phone"
          type="tel"
          required
          className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-[14px] text-slate-900 placeholder:text-slate-400 outline-none transition-all focus:border-teal-400 focus:ring-2 focus:ring-teal-100"
          placeholder="+1 (555) 000-0000"
        />
      </div>

      <div>
        <label htmlFor="clinicName" className="block text-[13px] font-medium text-slate-700 mb-1.5">
          Clinic Name <span className="text-slate-400 font-normal">(optional)</span>
        </label>
        <input
          id="clinicName"
          name="clinicName"
          type="text"
          className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-[14px] text-slate-900 placeholder:text-slate-400 outline-none transition-all focus:border-teal-400 focus:ring-2 focus:ring-teal-100"
          placeholder="Your clinic name"
        />
      </div>

      <div>
        <label htmlFor="message" className="block text-[13px] font-medium text-slate-700 mb-1.5">Message</label>
        <textarea
          id="message"
          name="message"
          required
          rows={4}
          className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-[14px] text-slate-900 placeholder:text-slate-400 outline-none transition-all focus:border-teal-400 focus:ring-2 focus:ring-teal-100 resize-none"
          placeholder="How can we help?"
        />
      </div>

      <button
        type="submit"
        disabled={status === 'loading'}
        className="w-full rounded-xl bg-teal-600 px-6 py-3 text-[14px] font-semibold text-white transition-all hover:bg-teal-700 hover:shadow-md disabled:opacity-60 disabled:cursor-not-allowed"
        style={{ boxShadow: '0 1px 3px 0 rgba(20,184,166,0.3)' }}
      >
        {status === 'loading' ? 'Sending...' : 'Send Message'}
      </button>
    </form>
  )
}
