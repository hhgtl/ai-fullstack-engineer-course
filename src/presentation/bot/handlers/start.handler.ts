import type { CommandContext, Context } from 'grammy'
import type { GreetingService } from '../../../application/greeting/greeting.service.js'

export function createStartHandler(greetingService: GreetingService) {
  return async (ctx: CommandContext<Context>) => {
    await greetingService.greet({
      chatId: ctx.chat.id,
      firstName: ctx.from?.first_name,
    })
  }
}
