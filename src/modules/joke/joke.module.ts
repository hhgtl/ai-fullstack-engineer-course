import { Composer } from 'grammy'
import type { Messenger } from '../../shared/ports/messenger.port.js'
import { JokeApiJokes } from './adapters/jokeapi/jokeapi.adapter.js'
import { JokeService } from './application/joke.service.js'
import { createJokeHandler } from './presentation/joke.handler.js'

export type JokeModuleDeps = {
  messenger: Messenger
}

// The only entry point of the module: other code must not import its internals.
export function createJokeModule({ messenger }: JokeModuleDeps) {
  // Only this module uses jokes, so its adapter is created here, not in the container.
  const jokes = new JokeApiJokes()
  const jokeService = new JokeService(messenger, jokes)

  const composer = new Composer()
  composer.command('joke', createJokeHandler(jokeService))

  return { composer }
}
