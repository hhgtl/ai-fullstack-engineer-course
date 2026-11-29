import { z } from 'zod'

// Telegram allows only these characters in a webhook secret token.
const WEBHOOK_SECRET_PATTERN = /^[A-Za-z0-9_-]{1,256}$/

const baseSchema = z.object({
  TELEGRAM_BOT_TOKEN: z.string('TELEGRAM_BOT_TOKEN is required').min(1, 'TELEGRAM_BOT_TOKEN is required'),
  PORT: z.coerce.number().int().positive().default(3000),
})

const envSchema = z.discriminatedUnion('BOT_MODE', [
  baseSchema.extend({
    BOT_MODE: z.literal('webhook'),
    TELEGRAM_WEBHOOK_SECRET: z
      .string('TELEGRAM_WEBHOOK_SECRET is required in webhook mode')
      .regex(WEBHOOK_SECRET_PATTERN, 'TELEGRAM_WEBHOOK_SECRET may contain only A-Z, a-z, 0-9, _ and - (1-256 chars)'),
  }),
  baseSchema.extend({
    BOT_MODE: z.literal('polling'),
  }),
])

export type BotMode = { mode: 'webhook'; webhookSecret: string } | { mode: 'polling' }

export type Config = {
  port: number
  telegramBotToken: string
  bot: BotMode
}

export function loadConfig(env: NodeJS.ProcessEnv = process.env): Config {
  // Webhook is the default: polling deletes the registered webhook, so it must be chosen explicitly.
  const result = envSchema.safeParse({ ...env, BOT_MODE: env.BOT_MODE || 'webhook' })

  if (!result.success) {
    throw new Error(`Invalid environment variables:\n${z.prettifyError(result.error)}`)
  }

  const parsed = result.data

  return {
    port: parsed.PORT,
    telegramBotToken: parsed.TELEGRAM_BOT_TOKEN,
    bot:
      parsed.BOT_MODE === 'webhook'
        ? { mode: 'webhook', webhookSecret: parsed.TELEGRAM_WEBHOOK_SECRET }
        : { mode: 'polling' },
  }
}
