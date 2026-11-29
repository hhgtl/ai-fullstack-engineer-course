import type { CommandContext, Context } from 'grammy'
import type { WeatherService } from '../application/weather.service.js'

export function createWeatherHandler(weatherService: WeatherService) {
  return async (ctx: CommandContext<Context>) => {
    await weatherService.sendCityMenu({ chatId: ctx.chat.id })
  }
}
