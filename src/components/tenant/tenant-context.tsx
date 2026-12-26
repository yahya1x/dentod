'use client'

import { createContext, useContext, type ReactNode } from 'react'

export interface TenantContextValue {
  name: string
  primaryColor: string
  secondaryColor: string
  logoUrl: string
  modules: string[]
  isMultiDoctor: boolean
  bookingFlow: 'doctor_first' | 'single_page'
  user: { id: string; name: string; email: string; role: string }
}

const TenantContext = createContext<TenantContextValue | null>(null)

export function TenantProvider({ value, children }: { value: TenantContextValue; children: ReactNode }) {
  return <TenantContext.Provider value={value}>{children}</TenantContext.Provider>
}

export function useTenant(): TenantContextValue {
  const ctx = useContext(TenantContext)
  if (!ctx) throw new Error('useTenant must be used within TenantProvider')
  return ctx
}
