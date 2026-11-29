import type { JokeCategory } from '../../application/joke-categories.js'

// Free, no API key, 120 requests per minute. Jokes are in English: JokeAPI has no Ukrainian.
export const JOKEAPI_BASE_URL = 'https://v2.jokeapi.dev/joke'

// Skips offensive jokes.
export const JOKEAPI_SAFE_MODE_PARAM = 'safe-mode'

export const JOKEAPI_REQUEST_TIMEOUT_MS = 5_000

// JokeAPI names of the bot's categories. "Dark" is not offered: with safe-mode it never returns a joke.
export const JOKEAPI_CATEGORIES: Record<JokeCategory, string> = {
  any: 'Any',
  programming: 'Programming',
  misc: 'Misc',
  pun: 'Pun',
  spooky: 'Spooky',
  christmas: 'Christmas',
}
