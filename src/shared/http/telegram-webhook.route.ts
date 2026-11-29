import { Hono } from 'hono'
import { webhookCallback, type Bot } from 'grammy'

// grammY rejects requests whose X-Telegram-Bot-Api-Secret-Token header
// does not match secretToken, so only Telegram can call this route.
export function createTelegramWebhookRoute(bot: Bot, secretToken: string) {
  return new Hono().post('/webhook', webhookCallback(bot, 'hono', { secretToken }))
}
