import type { GlobalAfterChangeHook, GlobalConfig } from 'payload'
import { syncDiscordChannelName, toLabState } from '../lib/discord/labStatus.ts'

/**
 * Runs for every way the status can change: the ESP32 button, Discord commands and the
 * admin panel. The rename happens after the response is sent, so nobody waits for Discord.
 */
const mirrorToDiscord: GlobalAfterChangeHook = async ({ doc }) => {
  const sync = () => syncDiscordChannelName(toLabState(doc.isOpen))
  try {
    // Imported here because this config is also loaded by scripts/, outside Next.js.
    const { after } = await import('next/server')
    after(sync)
  } catch {
    // Not inside a Next.js request, so there is no response to wait for.
    await sync()
  }
  return doc
}

export const LabStatus: GlobalConfig = {
  slug: 'lab-status',
  access: {
    read: () => true,
  },
  hooks: {
    afterChange: [mirrorToDiscord],
  },
  fields: [
    {
      name: 'isOpen',
      type: 'checkbox',
      defaultValue: false,
      required: true,
    },
    {
      name: 'message',
      type: 'text',
      defaultValue: 'Lab status will be updated when a team member checks in.',
    },
    {
      name: 'updatedBy',
      type: 'text',
      admin: {
        readOnly: true,
      },
    },
  ],
}