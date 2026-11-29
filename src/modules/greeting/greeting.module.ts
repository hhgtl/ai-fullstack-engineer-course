import { Composer } from 'grammy'
import type { Messenger } from '../../shared/ports/messenger.port.js'
import { GreetingService } from './application/greeting.service.js'
import { createStartHandler } from './presentation/start.handler.js'
import { createTextHandler } from './presentation/text.handler.js'

export type GreetingModuleDeps = {
  messenger: Messenger
}

// The only entry point of the module: other code must not import its internals.
export function createGreetingModule({ messenger }: GreetingModuleDeps) {
  const greetingService = new GreetingService(messenger)

  const composer = new Composer()
  composer.command('start', createStartHandler(greetingService))
  composer.on('message:text', createTextHandler(greetingService))

  return { composer }
}
