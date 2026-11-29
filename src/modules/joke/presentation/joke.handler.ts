import type { CommandContext, Context } from 'grammy'
import type { JokeService } from '../application/joke.service.js'

export function createJokeHandler(jokeService: JokeService) {
  return async (ctx: CommandContext<Context>) => {
    await jokeService.sendJoke({
      chatId: ctx.chat.id,
      // Text after the command: "/joke programming" -> "programming".
      text: ctx.match,
    })
  }
}
