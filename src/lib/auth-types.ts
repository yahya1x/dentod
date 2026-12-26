import { type DefaultSession } from 'next-auth'

export type UserRole = 'super_admin' | 'clinic_admin' | 'doctor' | 'receptionist' | 'billing_staff' | 'patient'

declare module 'next-auth' {
  interface Session {
    user: {
      id: string
      role: UserRole
      tenantId?: string
      tenantSchema?: string
    } & DefaultSession['user']
  }
}

declare module '@auth/core/jwt' {
  interface JWT {
    id: string
    role: UserRole
    tenantId?: string
    tenantSchema?: string
  }
}
