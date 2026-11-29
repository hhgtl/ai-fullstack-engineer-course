import { Hono } from 'hono'
import type { Bot } from 'grammy'
import { healthRoute } from './modules/health/presentation/health.route.js'
import { createTelegramWebhookRoute } from './shared/http/telegram-webhook.route.js'

export type AppDeps = {
  bot: Bot
  // Set only in webhook mode; without it the webhook route is not mounted.
  webhookSecret?: string
}

export function createApp({ bot, webhookSecret }: AppDeps) {
  const app = new Hono()

  app.route('/health', healthRoute)

  if (webhookSecret) {
    app.route('/telegram', createTelegramWebhookRoute(bot, webhookSecret))
  }

  return app
}
