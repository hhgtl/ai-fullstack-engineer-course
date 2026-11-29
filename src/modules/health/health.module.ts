import { healthRoute } from './presentation/health.route.js'

// The only entry point of the module: other code must not import its internals.
export function createHealthModule() {
  return {
    basePath: '/health',
    routes: healthRoute,
  }
}
