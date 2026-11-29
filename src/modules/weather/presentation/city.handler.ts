import type { CallbackQueryContext, Context } from 'grammy'
import { parseCityAction } from '../application/weather.actions.js'
import type { WeatherService } from '../application/weather.service.js'

// Handles a press on a city button from the /weather menu.
export function createCityHandler(weatherService: WeatherService) {
  return async (ctx: CallbackQueryContext<Context>) => {
    // Removes the loading indicator from the button. A failure here (e.g. the press is too old)
    // must not block the forecast or make Telegram retry the update.
    await ctx.answerCallbackQuery().catch((err: unknown) => {
      console.warn('answerCallbackQuery failed:', err)
    })

    const chatId = ctx.chat?.id
    const cityId = parseCityAction(ctx.callbackQuery.data)
    if (chatId === undefined || cityId === null) {
      return
    }

    await weatherService.sendForecast({ chatId, cityId })
  }
}
