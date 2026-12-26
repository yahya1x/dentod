import NextAuth from 'next-auth'
import Credentials from 'next-auth/providers/credentials'
import bcrypt from 'bcryptjs'
import { headers } from 'next/headers'
import { prisma } from '@/lib/db'
import type { UserRole } from '@/lib/auth-types'
import '@/lib/auth-types'

export const { auth, signIn, signOut, handlers } = NextAuth({
  providers: [
    Credentials({
      name: 'credentials',
      credentials: {
        email: { label: 'Email', type: 'email' },
        password: { label: 'Password', type: 'password' },
        portal: { label: 'Portal', type: 'text' },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) return null

        const email = credentials.email as string
        const password = credentials.password as string
        const portal = credentials.portal as string | undefined

        // Check if this is a tenant request (headers injected by proxy)
        const h = await headers()
        const tenantSchema = h.get('x-tenant-schema')
        const tenantId = h.get('x-tenant-id')

        if (tenantSchema && tenantId) {
          // Tenant login — query tenant schema
          if (!/^tenant_[a-z0-9_]+$/.test(tenantSchema)) return null

          // Patient portal login — query the patients table
          if (portal === 'patient') {
            try {
              const patients = await prisma.$queryRawUnsafe<Array<{
                id: string
                email: string
                full_name: string
                password_hash: string | null
              }>>(
                `SELECT id, email, full_name, password_hash FROM "${tenantSchema}".patients WHERE email = $1 AND is_active = true AND password_hash IS NOT NULL LIMIT 1`,
                email.toLowerCase(),
              )

              const patient = patients[0]
              if (!patient || !patient.password_hash) return null

              const valid = await bcrypt.compare(password, patient.password_hash)
              if (!valid) return null

              return {
                id: patient.id,
                name: patient.full_name,
                email: patient.email,
                role: 'patient' as UserRole,
                tenantId,
                tenantSchema,
              }
            } catch {
              return null
            }
          }

          // Tenant staff login — query tenant schema
          try {
            const users = await prisma.$queryRawUnsafe<Array<{
              id: string
              email: string
              name: string
              role: string
              password_hash: string
            }>>(
              `SELECT id, email, name, role, password_hash FROM "${tenantSchema}".users WHERE email = $1 AND is_active = true LIMIT 1`,
              email
            )

            const user = users[0]
            if (!user) return null

            const valid = await bcrypt.compare(password, user.password_hash)
            if (!valid) return null

            return {
              id: user.id,
              name: user.name,
              email: user.email,
              role: user.role as UserRole,
              tenantId,
              tenantSchema,
            }
          } catch {
            return null
          }
        }

        // Super admin login
        const admin = await prisma.superAdmin.findUnique({ where: { email } })
        if (!admin) return null

        const valid = await bcrypt.compare(password, admin.passwordHash)
        if (!valid) return null

        return {
          id: admin.id,
          name: admin.name,
          email: admin.email,
          role: 'super_admin' as UserRole,
        }
      },
    }),
  ],
  session: { strategy: 'jwt' },
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id as string
        token.role = (user as any).role ?? 'super_admin'
        token.tenantId = (user as any).tenantId
        token.tenantSchema = (user as any).tenantSchema
      }
      return token
    },
    async session({ session, token }) {
      if (token && session.user) {
        session.user.id = token.id
        session.user.role = token.role
        session.user.tenantId = token.tenantId
        session.user.tenantSchema = token.tenantSchema
      }
      return session
    },
  },
  pages: { signIn: '/login' },
})
