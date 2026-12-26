'use server'

import { z } from 'zod'
import { prisma } from '@/lib/db'

const contactSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  email: z.string().email('Invalid email address'),
  phone: z.string().min(1, 'Phone number is required'),
  message: z.string().min(1, 'Message is required'),
  clinicName: z.string().optional(),
})

export async function submitContact(
  formData: FormData
): Promise<{ success: true } | { error: string }> {
  const raw = {
    name: formData.get('name'),
    email: formData.get('email'),
    phone: formData.get('phone'),
    message: formData.get('message'),
    clinicName: formData.get('clinicName') || undefined,
  }

  const parsed = contactSchema.safeParse(raw)
  if (!parsed.success) {
    return { error: parsed.error.issues[0].message }
  }

  await prisma.contactSubmission.create({
    data: parsed.data,
  })

  // Send Slack notification (fire-and-forget)
  try {
    await fetch(
      '',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: `New Contact Submission\nName: ${parsed.data.name}\nEmail: ${parsed.data.email}\nPhone: ${parsed.data.phone}${parsed.data.clinicName ? `\nClinic: ${parsed.data.clinicName}` : ''}\nMessage: ${parsed.data.message}`,
        }),
      }
    )
  } catch {
    // Slack failure should not block the submission
  }

  return { success: true }
}
