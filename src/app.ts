import { Hono } from 'hono'
import type { Bot } from 'grammy'
import { healthRoute } from './presentation/http/health.route.js'
import { createTelegramRoute } from './presentation/http/telegram.route.js'

export type AppDeps = {
  bot: Bot
  // Set only in webhook mode; without it the webhook route is not mounted.
  webhookSecret?: string
}

export function createApp({ bot, webhookSecret }: AppDeps) {
  const app = new Hono()

  app.route('/health', healthRoute)

  if (webhookSecret) {
    app.route('/telegram', createTelegramRoute(bot, webhookSecret))
  }

  return app
}
