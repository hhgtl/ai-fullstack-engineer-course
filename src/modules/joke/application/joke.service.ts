import type { Messenger } from '../../../shared/ports/messenger.port.js'
import { JOKE_CATEGORIES, parseJokeCategory } from './joke-categories.js'
import { JokesUnavailableError } from './joke.errors.js'
import type { Joke, Jokes } from './ports/jokes.port.js'

export type SendJokeInput = {
  chatId: number
  // Argument after the command, e.g. "programming".
  text: string
}

// Keeps the reply short when the user sends a long unknown category.
const MAX_SHOWN_INPUT_LENGTH = 30

const CATEGORIES_HELP = [
  'Категорії:',
  ...JOKE_CATEGORIES.map(({ id, description }) => `${id} — ${description}`),
  '',
  'Наприклад: /joke programming',
].join('\n')

export class JokeService {
  constructor(
    private readonly messenger: Messenger,
    private readonly jokes: Jokes,
  ) {}

  async sendJoke({ chatId, text }: SendJokeInput): Promise<void> {
    await this.messenger.sendMessage(chatId, await this.buildReply(text))
  }

  private async buildReply(text: string): Promise<string> {
    const parsed = parseJokeCategory(text)
    if (!parsed.ok) {
      return parsed.error === 'missing'
        ? `Вкажи категорію жарту.\n\n${CATEGORIES_HELP}`
        : `Не знаю категорії «${truncate(parsed.input)}».\n\n${CATEGORIES_HELP}`
    }

    try {
      return formatJoke(await this.jokes.getRandomJoke(parsed.category))
    } catch (err) {
      if (err instanceof JokesUnavailableError) {
        return 'Не вдалося знайти жарт, спробуй пізніше.'
      }
      throw err
    }
  }
}

function formatJoke(joke: Joke): string {
  return joke.kind === 'one-liner' ? joke.text : `${joke.setup}\n\n${joke.punchline}`
}

function truncate(value: string): string {
  return value.length > MAX_SHOWN_INPUT_LENGTH ? `${value.slice(0, MAX_SHOWN_INPUT_LENGTH)}…` : value
}
