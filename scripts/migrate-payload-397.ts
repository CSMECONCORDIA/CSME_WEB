import { createRequire } from 'node:module'
import type { Migration } from 'payload'

if (process.env.NODE_ENV !== 'production') {
  throw new Error('Set NODE_ENV=production before running the Payload 3.97 migration.')
}

const databaseURL = process.env.DATABASE_URL ?? ''
if (!databaseURL.startsWith('libsql://') && !databaseURL.startsWith('https://')) {
  throw new Error('DATABASE_URL must point to the Turso database before running this migration.')
}

// Skip Payload's development schema push and its data-loss confirmation prompt.
process.env.PAYLOAD_MIGRATING = 'true'

const appRequire = createRequire(import.meta.url)
const sqliteRequire = createRequire(appRequire.resolve('@payloadcms/db-sqlite'))
const drizzleRequire = createRequire(sqliteRequire.resolve('@payloadcms/drizzle'))
const prompts = drizzleRequire('prompts')
prompts.inject([true])

const [{ default: config }, { getPayload }] = await Promise.all([
  import('../payload.config.ts'),
  import('payload'),
])

const payload = await getPayload({ config })
try {
  const { payload397Migrations } = await import('../migrations/payload397.ts')
  await payload.db.migrate({ migrations: payload397Migrations as unknown as Migration[] })
} finally {
  await payload.destroy()
}
