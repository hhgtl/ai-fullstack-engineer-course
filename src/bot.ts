import { Bot } from 'grammy'
import type { GreetingService } from './modules/greeting/application/greeting.service.js'
import { createStartHandler } from './modules/greeting/presentation/start.handler.js'
import { createTextHandler } from './modules/greeting/presentation/text.handler.js'

export type BotServices = {
  greetingService: GreetingService
}

export function createBot(token: string) {
  const bot = new Bot(token)

  // Used in polling mode; in webhook mode errors reach Hono and Telegram retries the update.
  bot.catch((err) => {
    console.error(`Error while handling update ${err.ctx.update.update_id}:`, err.error)
  })

  return bot
}

export function registerBotHandlers(bot: Bot, { greetingService }: BotServices) {
  bot.command('start', createStartHandler(greetingService))
  bot.on('message:text', createTextHandler(greetingService))
}
