import { createApp } from './app.js'
import { createBot, registerModules } from './bot.js'
import type { Config } from './config.js'
import { createGreetingModule } from './modules/greeting/greeting.module.js'
import { createHealthModule } from './modules/health/health.module.js'
import { TelegramMessenger } from './shared/adapters/telegram/telegram.messenger.js'

// Composition root: the only place that knows about every module and adapter and wires them together.
export function createContainer(config: Config) {
  const bot = createBot(config.telegramBotToken)

  // Shared adapters
  const messenger = new TelegramMessenger(bot.api)

  // Modules
  const greetingModule = createGreetingModule({ messenger })
  const healthModule = createHealthModule()

  registerModules(bot, [
    // greeting echoes any text, so it must stay last.
    greetingModule,
  ])

  const app = createApp({
    bot,
    webhookSecret: config.bot.mode === 'webhook' ? config.bot.webhookSecret : undefined,
    modules: [healthModule],
  })

  return { app, bot }
}
