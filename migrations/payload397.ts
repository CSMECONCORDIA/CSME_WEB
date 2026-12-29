import { sql, type MigrateDownArgs, type MigrateUpArgs } from '@payloadcms/db-sqlite'

// Payload 3.97 reads this column every time it loads a user, so logins fail without it.
// SQLite can't add a column whose default is the current time, so it starts empty.
export async function up({ db }: MigrateUpArgs): Promise<void> {
  // SQLite has no ADD COLUMN IF NOT EXISTS.
  const existing = await db.run(
    sql`SELECT 1 FROM pragma_table_info('users') WHERE name = 'reset_password_requested_at';`,
  )
  if (existing.rows.length === 0) {
    await db.run(sql`ALTER TABLE \`users\` ADD \`reset_password_requested_at\` text;`)
  }
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.run(sql`ALTER TABLE \`users\` DROP COLUMN \`reset_password_requested_at\`;`)
}

export const payload397Migrations = [{ name: '20261229_payload_397', up, down }]
