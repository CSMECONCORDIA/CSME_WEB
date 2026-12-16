// Mirrors the lab status to the name of one Discord channel. The website is the
// source of truth; nothing is ever read back from Discord into the site.

export type LabState = 'open' | 'closed'

/** The channel name shown for each status. Change the wording here only. */
export const LAB_CHANNEL_NAMES: Record<LabState, string> = {
  open: '🟢 Lab: OPEN',
  closed: '🔴 Lab: CLOSED',
}

export function toLabState(isOpen: boolean | null | undefined): LabState {
  return isOpen ? 'open' : 'closed'
}

export type SyncResult = 'updated' | 'unchanged' | 'rate-limited' | 'not-configured' | 'failed'

const DISCORD_API = 'https://discord.com/api/v10'
const TIMEOUT_MS = 5000

// Discord rewrites names in these channel types ("🟢 Lab: OPEN" -> "🟢-lab-open").
const TEXT_CHANNEL_TYPES = [0, 5] // text, announcement

function nameMatches(channel: { name?: string; type?: number }, wanted: string): boolean {
  if (channel.name === wanted) return true
  if (!channel.name || !TEXT_CHANNEL_TYPES.includes(channel.type ?? -1)) return false
  const simplify = (name: string) => name.toLowerCase().replace(/[\s:_-]+/g, '')
  return simplify(channel.name) === simplify(wanted)
}

/**
 * Renames the Discord channel to match the status, if it doesn't already.
 * Never throws and never waits out a rate limit: Discord allows about 2 renames per
 * 10 minutes, so a missed one is picked up later by /api/cron/discord-lab-status.
 */
export async function syncDiscordChannelName(status: LabState): Promise<SyncResult> {
  const token = process.env.DISCORD_BOT_TOKEN
  const channelId = process.env.DISCORD_STATUS_CHANNEL_ID
  if (!token || !channelId) return 'not-configured'

  const url = `${DISCORD_API}/channels/${channelId}`
  const authorization = `Bot ${token}`
  const wanted = LAB_CHANNEL_NAMES[status]

  try {
    // Reading first is cheap; only renames count against the strict limit.
    const current = await fetch(url, {
      headers: { Authorization: authorization },
      cache: 'no-store',
      signal: AbortSignal.timeout(TIMEOUT_MS),
    })
    if (!current.ok) return await logFailure('read', current)
    if (nameMatches(await current.json(), wanted)) return 'unchanged'

    const renamed = await fetch(url, {
      method: 'PATCH',
      headers: {
        Authorization: authorization,
        'Content-Type': 'application/json',
        'X-Audit-Log-Reason': 'Lab status changed on the CSME website',
      },
      body: JSON.stringify({ name: wanted }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    })
    if (!renamed.ok) return await logFailure('rename', renamed)
    return 'updated'
  } catch (error) {
    console.error('Discord channel sync failed:', error)
    return 'failed'
  }
}

async function logFailure(action: 'read' | 'rename', res: Response): Promise<SyncResult> {
  const body = await res.text()
  if (res.status === 429) {
    let retryAfter: unknown = res.headers.get('retry-after')
    try {
      retryAfter = JSON.parse(body).retry_after ?? retryAfter
    } catch {
      // Not JSON (e.g. a Cloudflare page): the header value is used.
    }
    console.warn(`Discord channel ${action} rate limited, retry_after=${retryAfter}s`)
    return 'rate-limited'
  }
  console.error(`Discord channel ${action} failed: ${res.status} ${body.slice(0, 300)}`)
  return 'failed'
}
