import { Hono } from 'hono'
import { healthRoute } from './presentation/http/health.route.js'

export function createApp() {
  const app = new Hono()

  app.route('/health', healthRoute)

  return app
}
