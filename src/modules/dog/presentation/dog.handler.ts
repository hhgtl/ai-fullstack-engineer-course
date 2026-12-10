import type { CommandContext, Context } from 'grammy'
import type { DogService } from '../application/dog.service.js'

// Words after the command are ignored: "/dog please" works like "/dog".
export function createDogHandler(dogService: DogService) {
  return async (ctx: CommandContext<Context>) => {
    await dogService.sendRandomPhoto({ chatId: ctx.chat.id })
  }
}
