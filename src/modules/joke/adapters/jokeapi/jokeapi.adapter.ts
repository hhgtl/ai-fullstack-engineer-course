import { z } from 'zod'
import type { JokeCategory } from '../../application/joke-categories.js'
import { JokesUnavailableError } from '../../application/joke.errors.js'
import type { Joke, Jokes } from '../../application/ports/jokes.port.js'

// Free, no API key, 120 requests per minute. safe-mode skips offensive jokes.
// Jokes are in English: JokeAPI has no Ukrainian.
const API_BASE_URL = 'https://v2.jokeapi.dev/joke'
const REQUEST_TIMEOUT_MS = 5_000

// JokeAPI names of the bot's categories. "Dark" is not offered: with safe-mode it never returns a joke.
const API_CATEGORIES: Record<JokeCategory, string> = {
  any: 'Any',
  programming: 'Programming',
  misc: 'Misc',
  pun: 'Pun',
  spooky: 'Spooky',
  christmas: 'Christmas',
}

// On failure JokeAPI responds with { error: true, message }, which fails this schema.
const responseSchema = z.discriminatedUnion('type', [
  z.object({ error: z.literal(false), type: z.literal('single'), joke: z.string().min(1) }),
  z.object({ error: z.literal(false), type: z.literal('twopart'), setup: z.string().min(1), delivery: z.string().min(1) }),
])

// Not cached: every call should return a new random joke.
export class JokeApiJokes implements Jokes {
  async getRandomJoke(category: JokeCategory): Promise<Joke> {
    const url = `${API_BASE_URL}/${API_CATEGORIES[category]}?safe-mode`

    let body: unknown
    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS) })
      if (!response.ok) {
        throw new Error(`Unexpected HTTP status ${response.status}`)
      }
      body = await response.json()
    } catch (err) {
      throw new JokesUnavailableError({ cause: err })
    }

    const parsed = responseSchema.safeParse(body)
    if (!parsed.success) {
      throw new JokesUnavailableError({ cause: parsed.error })
    }

    const joke = parsed.data
    return joke.type === 'single'
      ? { kind: 'one-liner', text: joke.joke }
      : { kind: 'setup-punchline', setup: joke.setup, punchline: joke.delivery }
  }
}
