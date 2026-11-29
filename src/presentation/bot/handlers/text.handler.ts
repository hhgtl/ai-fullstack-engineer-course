import type { Context, Filter } from 'grammy'
import type { GreetingService } from '../../../application/greeting/greeting.service.js'

export function createTextHandler(greetingService: GreetingService) {
  return async (ctx: Filter<Context, 'message:text'>) => {
    await greetingService.echo({
      chatId: ctx.chat.id,
      text: ctx.message.text,
    })
  }
}
