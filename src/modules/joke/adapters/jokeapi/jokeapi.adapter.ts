import type { JokeCategory } from '../../application/joke-categories.js'
import { JokesUnavailableError } from '../../application/joke.errors.js'
import type { Joke, Jokes } from '../../application/ports/jokes.port.js'
import {
  JOKEAPI_BASE_URL,
  JOKEAPI_CATEGORIES,
  JOKEAPI_REQUEST_TIMEOUT_MS,
  JOKEAPI_SAFE_MODE_PARAM,
} from './jokeapi.constants.js'
import { jokeApiResponseSchema } from './jokeapi.schema.js'
import type { JokeApiResponse } from './jokeapi.types.js'

// Not cached: every call should return a new random joke.
export class JokeApiJokes implements Jokes {
  async getRandomJoke(category: JokeCategory): Promise<Joke> {
    const url = `${JOKEAPI_BASE_URL}/${JOKEAPI_CATEGORIES[category]}?${JOKEAPI_SAFE_MODE_PARAM}`

    let body: unknown
    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(JOKEAPI_REQUEST_TIMEOUT_MS) })
      if (!response.ok) {
        throw new Error(`Unexpected HTTP status ${response.status}`)
      }
      body = await response.json()
    } catch (err) {
      throw new JokesUnavailableError({ cause: err })
    }

    const parsed = jokeApiResponseSchema.safeParse(body)
    if (!parsed.success) {
      throw new JokesUnavailableError({ cause: parsed.error })
    }

    return toJoke(parsed.data)
  }
}

function toJoke(response: JokeApiResponse): Joke {
  return response.type === 'single'
    ? { kind: 'one-liner', text: response.joke }
    : { kind: 'setup-punchline', setup: response.setup, punchline: response.delivery }
}
