import { NextRequest, NextResponse } from 'next/server'
import { getPayload } from 'payload'
import config from '@payload-config'
import { syncDiscordChannelName, toLabState } from '@/lib/discord/labStatus'

/**
 * Catches up the Discord channel name when an earlier rename was rate limited or failed.
 * Called on a schedule with "Authorization: Bearer <CRON_SECRET>" (see the README).
 */
export async function GET(request: NextRequest) {
  const secret = process.env.CRON_SECRET
  if (!secret) {
    return NextResponse.json({ error: 'CRON_SECRET is not configured' }, { status: 503 })
  }
  if (request.headers.get('Authorization') !== `Bearer ${secret}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const payload = await getPayload({ config })
    const labStatus = await payload.findGlobal({ slug: 'lab-status' })
    const status = toLabState(labStatus.isOpen)
    const result = await syncDiscordChannelName(status)

    // A rate limit is expected now and then; real problems show up as failed cron runs.
    const broken = result === 'failed' || result === 'not-configured'
    return NextResponse.json({ status, result }, { status: broken ? 502 : 200 })
  } catch (error) {
    // The status couldn't be read, so leave the channel name alone.
    console.error('Error reading lab status for Discord sync:', error)
    return NextResponse.json({ error: 'Failed to read lab status' }, { status: 500 })
  }
}

export const dynamic = 'force-dynamic'
