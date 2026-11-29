// Exposes the local server to the internet through ngrok, so Telegram can reach the webhook.
// Run with `pnpm tunnel`; NGROK_DOMAIN and PORT are read from .env.
import { spawn } from 'node:child_process'

const domain = process.env.NGROK_DOMAIN?.trim().replace(/^https?:\/\//, '').replace(/\/+$/, '')
const port = process.env.PORT || '3000'

if (!domain) {
  console.error(
    'NGROK_DOMAIN is not set.\n' +
      'Add your static domain from https://dashboard.ngrok.com/domains to .env, for example:\n' +
      '  NGROK_DOMAIN=your-name.ngrok-free.app',
  )
  process.exit(1)
}

console.log(`Tunnel: https://${domain} -> http://localhost:${port}`)
console.log(`Webhook URL for setWebhook: https://${domain}/telegram/webhook\n`)

const ngrok = spawn('ngrok', ['http', port, '--url', `https://${domain}`], { stdio: 'inherit' })

ngrok.on('error', (err) => {
  if (err.code === 'ENOENT') {
    console.error('ngrok is not installed. Install it with: brew install ngrok')
  } else {
    console.error('Failed to start ngrok:', err)
  }
  process.exit(1)
})

ngrok.on('exit', (code, signal) => {
  process.exit(signal ? 0 : (code ?? 0))
})
