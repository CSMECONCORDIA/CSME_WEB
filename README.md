This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Lab status in a Discord channel name

When the lab status changes (ESP32 button, Discord commands or admin panel), the site renames one
Discord channel to `🟢 Lab: OPEN` or `🔴 Lab: CLOSED`. The site is the source of truth: renaming the
channel by hand changes nothing on the site. The names are set in `lib/discord/labStatus.ts`.

Discord allows about 2 renames per 10 minutes, so if the status flips quickly the channel can lag
behind. A GitHub Actions workflow (`.github/workflows/discord-lab-status.yml`) calls
`/api/cron/discord-lab-status` about every 10 minutes and corrects it.

### Setup

1. **Create the bot.** In the [Discord Developer Portal](https://discord.com/developers/applications),
   open the existing CSME application (the one used for the `/lab-open` commands) or create one. On the
   **Bot** page, click **Reset Token** and copy the token. Resetting invalidates the old token. No
   privileged intents are needed.
2. **Invite it.** Under **OAuth2 > URL Generator**, tick the `bot` scope and open the generated URL. For
   permissions, either:
   - tick only **Manage Channels**, which lets the bot manage every channel; or
   - tick nothing (safer), then in the status channel's **Edit Channel > Permissions**, add the bot and
     allow **View Channel** and **Manage Channel**.

   If the status channel is a voice channel that members can't join, also allow the bot **Connect** on
   that channel. Discord requires it to edit voice channels.
3. **Get the channel ID.** In Discord, turn on **User Settings > Advanced > Developer Mode**, then
   right-click the channel and choose **Copy Channel ID**.
4. **Set the variables on Vercel.** Under **Project > Settings > Environment Variables**, add these for
   **Production** only, so preview deployments don't rename the real channel. Then redeploy.

   | Variable | Value |
   |---|---|
   | `DISCORD_BOT_TOKEN` | Token from step 1 |
   | `DISCORD_STATUS_CHANNEL_ID` | ID from step 3 |
   | `CRON_SECRET` | A long random string, e.g. from `openssl rand -hex 32` |

5. **Test it.** This should return `"result":"updated"` or `"unchanged"`:

   ```bash
   curl -H "Authorization: Bearer <CRON_SECRET>" https://csme.ecaconcordia.ca/api/cron/discord-lab-status
   ```

   `"failed"` means Discord refused the request; the reason is in the Vercel function logs.

### The scheduled sync

1. In the GitHub repository, go to **Settings > Secrets and variables > Actions**, click **New repository
   secret**, and add `CRON_SECRET` with the same value as on Vercel.
2. Once the workflow is on `main`, open **Actions > Sync lab status to Discord > Run workflow** to test it.

It runs on GitHub because Vercel's Hobby plan only allows cron jobs that run once a day. GitHub can start
scheduled runs late, and turns them off in public repositories after 60 days without activity. Turn it
back on from the same Actions page.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
