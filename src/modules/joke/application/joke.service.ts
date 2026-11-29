import type { Messenger } from '../../../shared/ports/messenger.port.js'
import { JokesUnavailableError } from './joke.errors.js'
import type { Joke, Jokes } from './ports/jokes.port.js'

export type SendJokeInput = {
  chatId: number
}

export class JokeService {
  constructor(
    private readonly messenger: Messenger,
    private readonly jokes: Jokes,
  ) {}

  async sendJoke({ chatId }: SendJokeInput): Promise<void> {
    await this.messenger.sendMessage(chatId, await this.buildReply())
  }

  private async buildReply(): Promise<string> {
    try {
      return formatJoke(await this.jokes.getRandomJoke())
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
