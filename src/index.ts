import { serve } from '@hono/node-server'
import { loadConfig } from './config.js'
import { createContainer } from './container.js'

const config = loadConfig()
const { app, bot } = createContainer(config)

if (config.bot.mode === 'webhook') {
  // Fetch bot info before accepting requests: fails fast on a bad token, and
  // the webhook handler then rejects a wrong secret without calling Telegram.
  await bot.init()
}

const server = serve({ fetch: app.fetch, port: config.port }, (info) => {
  console.log(`Server listening on port ${info.port} (bot mode: ${config.bot.mode})`)
})

if (config.bot.mode === 'polling') {
  bot
    .start({ onStart: (me) => console.log(`Bot @${me.username} is polling for updates`) })
    .catch((err: unknown) => {
      console.error('Bot polling failed:', err)
      process.exit(1)
    })
}

async function shutdown() {
  if (bot.isRunning()) {
    await bot.stop()
  }
  server.close()
}

process.once('SIGINT', shutdown)
process.once('SIGTERM', shutdown)
