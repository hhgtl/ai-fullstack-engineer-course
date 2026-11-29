import { Bot, type Composer, type Context } from 'grammy'

// What a module has to expose to plug its handlers into the bot.
export type BotModule = {
  composer: Composer<Context>
}

export function createBot(token: string) {
  const bot = new Bot(token)

  // Used in polling mode; in webhook mode errors reach Hono and Telegram retries the update.
  bot.catch((err) => {
    console.error(`Error while handling update ${err.ctx.update.update_id}:`, err.error)
  })

  return bot
}

// Modules are tried in order: the first handler that matches an update wins.
export function registerModules(bot: Bot, modules: BotModule[]) {
  for (const module of modules) {
    bot.use(module.composer)
  }
}
