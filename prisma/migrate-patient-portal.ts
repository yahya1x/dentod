import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient } from '../src/generated/prisma'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

// Load .env / .env.local so this script works standalone via `npx tsx`
for (const file of ['.env', '.env.local', 'prisma/.env']) {
  try {
    const content = readFileSync(resolve(process.cwd(), file), 'utf-8').replace(/\r\n/g, '\n').replace(/\r/g, '\n')
    for (const line of content.split('\n')) {
      const m = line.match(/^([^#=\s][^=]*)=(.*)$/)
      if (m) process.env[m[1].trim()] ??= m[2].trim().replace(/^["']|["']$/g, '').trim()
    }
  } catch { /* file not found — skip */ }
}

const connectionString = process.env.DATABASE_URL!
const adapter = new PrismaPg({ connectionString })
const prisma = new PrismaClient({ adapter })

const SCHEMA_RE = /^tenant_[a-z0-9_]+$/

async function main() {
  const tenants = await prisma.tenant.findMany({ select: { subdomain: true, name: true } })
  console.log(`Found ${tenants.length} tenant(s).`)

  for (const t of tenants) {
    // Same convention as provisioning / proxy: tenant_<subdomain with dashes → underscores>
    const schema = `tenant_${t.subdomain.replace(/-/g, '_')}`
    if (!SCHEMA_RE.test(schema)) {
      console.warn(`  ! skipping invalid schema: ${schema}`)
      continue
    }
    await prisma.$executeRawUnsafe(`ALTER TABLE "${schema}".patients ADD COLUMN IF NOT EXISTS password_hash       TEXT`)
    await prisma.$executeRawUnsafe(`ALTER TABLE "${schema}".patients ADD COLUMN IF NOT EXISTS reset_token         TEXT`)
    await prisma.$executeRawUnsafe(`ALTER TABLE "${schema}".patients ADD COLUMN IF NOT EXISTS reset_token_expires TIMESTAMPTZ`)
    console.log(`  ✓ migrated ${schema} (${t.name})`)
  }

  console.log('Done.')
}

main()
  .catch((err) => {
    console.error(err)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
