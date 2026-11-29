import { Hono } from 'hono'
import type { Bot } from 'grammy'
import { createTelegramWebhookRoute } from './shared/http/telegram-webhook.route.js'

// What a module has to expose to plug its HTTP routes into the app.
export type HttpModule = {
  basePath: string
  routes: Hono
}

export type AppDeps = {
  bot: Bot
  // Set only in webhook mode; without it the webhook route is not mounted.
  webhookSecret?: string
  modules: HttpModule[]
}

export function createApp({ bot, webhookSecret, modules }: AppDeps) {
  const app = new Hono()

  for (const module of modules) {
    app.route(module.basePath, module.routes)
  }

  if (webhookSecret) {
    app.route('/telegram', createTelegramWebhookRoute(bot, webhookSecret))
  }

  return app
}
