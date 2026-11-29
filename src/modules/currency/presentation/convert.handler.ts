import type { CommandContext, Context } from 'grammy'
import type { CurrencyService } from '../application/currency.service.js'

export function createConvertHandler(currencyService: CurrencyService) {
  return async (ctx: CommandContext<Context>) => {
    await currencyService.convert({
      chatId: ctx.chat.id,
      // Text after the command: "/convert 100 USD UAH" -> "100 USD UAH".
      text: ctx.match,
    })
  }
}
