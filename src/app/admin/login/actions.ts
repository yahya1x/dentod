'use server'

import { signOut } from '@/lib/auth'

export async function clearSession() {
  await signOut({ redirect: false })
}
