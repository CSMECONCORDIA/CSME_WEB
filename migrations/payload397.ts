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

// The Vercel Blob plugin 3.97 adds a hidden `_objectKey` field to media, so every media query needs
// this column. It is a separate migration because the one above has already run on Turso.
export async function upMediaObjectKey({ db }: MigrateUpArgs): Promise<void> {
  const existing = await db.run(
    sql`SELECT 1 FROM pragma_table_info('media') WHERE name = '_objectkey';`,
  )
  if (existing.rows.length === 0) {
    await db.run(sql`ALTER TABLE \`media\` ADD \`_objectkey\` text;`)
  }
}

export async function downMediaObjectKey({ db }: MigrateDownArgs): Promise<void> {
  await db.run(sql`ALTER TABLE \`media\` DROP COLUMN \`_objectkey\`;`)
}

export const payload397Migrations = [
  { name: '20261229_payload_397', up, down },
  { name: '20261229_payload_397_media_object_key', up: upMediaObjectKey, down: downMediaObjectKey },
]
