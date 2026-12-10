// Registers the Telegram webhook with the token and secret from .env,
// and the command list shown in the bot's "Menu" button.
// Usage: pnpm webhook:set [base-url]
//   Without base-url the ngrok tunnel is used: https://<NGROK_DOMAIN>.
//   On a server pass its public URL: pnpm webhook:set https://bot.example.com

const WEBHOOK_PATH = '/telegram/webhook'
// Telegram allows only these characters in a webhook secret token.
const SECRET_PATTERN = /^[A-Za-z0-9_-]{1,256}$/

// Shown in the bot's "Menu" button. Keep in sync with the commands registered in src/modules.
const BOT_COMMANDS = [
  { command: 'start', description: 'Привітання' },
  { command: 'convert', description: 'Конвертувати валюту: /convert 100 USD UAH' },
  { command: 'weather', description: 'Прогноз погоди в обласних центрах' },
  { command: 'joke', description: 'Випадковий жарт англійською, можна з категорією: /joke programming' },
  { command: 'dog', description: 'Випадкове фото собаки' },
]

function fail(message) {
  console.error(message)
  process.exit(1)
}

const token = process.env.TELEGRAM_BOT_TOKEN?.trim()
const secret = process.env.TELEGRAM_WEBHOOK_SECRET?.trim()

if (!token) fail('TELEGRAM_BOT_TOKEN is not set in .env')
if (!secret) fail('TELEGRAM_WEBHOOK_SECRET is not set in .env. Generate one with: openssl rand -hex 32')
if (!SECRET_PATTERN.test(secret)) fail('TELEGRAM_WEBHOOK_SECRET may contain only A-Z, a-z, 0-9, _ and - (1-256 chars)')

const base = process.argv[2]?.trim() || process.env.NGROK_DOMAIN?.trim()
if (!base) fail('Pass the base URL (pnpm webhook:set https://bot.example.com) or set NGROK_DOMAIN in .env')

let webhookUrl
try {
  webhookUrl = new URL(WEBHOOK_PATH, /^[a-z]+:\/\//i.test(base) ? base : `https://${base}`)
} catch {
  fail(`Invalid base URL: ${base}`)
}
if (webhookUrl.protocol !== 'https:') fail('Telegram accepts only HTTPS webhook URLs')

async function callApi(method, params = {}) {
  const response = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(params),
  })
  const data = await response.json().catch(() => ({ ok: false, error_code: response.status, description: 'Non-JSON response' }))
  if (!data.ok) throw new Error(`${method} failed: ${data.error_code} ${data.description}`)
  return data.result
}

try {
  await callApi('setWebhook', {
    url: webhookUrl.href,
    secret_token: secret,
    // Skip updates Telegram is still retrying against the old webhook.
    drop_pending_updates: true,
  })
  console.log(`Webhook set: ${webhookUrl.href}`)

  await callApi('setMyCommands', { commands: BOT_COMMANDS })
  console.log(`Commands set: ${BOT_COMMANDS.map(({ command }) => `/${command}`).join(', ')}`)

  const info = await callApi('getWebhookInfo')
  console.log(`Pending updates: ${info.pending_update_count}`)
  if (info.last_error_message) {
    const at = new Date(info.last_error_date * 1000).toLocaleString()
    console.log(`Last delivery error (${at}): ${info.last_error_message}`)
  }
} catch (err) {
  fail(err instanceof Error ? err.message : String(err))
}
