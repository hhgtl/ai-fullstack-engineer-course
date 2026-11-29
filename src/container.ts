import { TelegramMessenger } from './adapters/telegram/telegram.messenger.js'
import { createApp } from './app.js'
import { GreetingService } from './application/greeting/greeting.service.js'
import type { Config } from './config.js'
import { createBot, registerBotHandlers } from './presentation/bot/bot.js'

// Composition root: the only place that knows about every layer and wires them together.
export function createContainer(config: Config) {
  const bot = createBot(config.telegramBotToken)

  // Adapters
  const messenger = new TelegramMessenger(bot.api)

  // Application
  const greetingService = new GreetingService(messenger)

  // Presentation
  registerBotHandlers(bot, { greetingService })
  const app = createApp({
    bot,
    webhookSecret: config.bot.mode === 'webhook' ? config.bot.webhookSecret : undefined,
  })

  return { app, bot }
}
