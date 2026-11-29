import { Composer } from 'grammy'
import type { Messenger } from '../../shared/ports/messenger.port.js'
import { OpenMeteoWeatherForecast } from './adapters/open-meteo/open-meteo.adapter.js'
import { CITY_ACTION_PATTERN } from './application/weather.actions.js'
import { WeatherService } from './application/weather.service.js'
import { createCityHandler } from './presentation/city.handler.js'
import { createWeatherHandler } from './presentation/weather.handler.js'

export type WeatherModuleDeps = {
  messenger: Messenger
}

// The only entry point of the module: other code must not import its internals.
export function createWeatherModule({ messenger }: WeatherModuleDeps) {
  // Only this module uses forecasts, so its adapter is created here, not in the container.
  const weatherForecast = new OpenMeteoWeatherForecast()
  const weatherService = new WeatherService(messenger, weatherForecast)

  const composer = new Composer()
  composer.command('weather', createWeatherHandler(weatherService))
  composer.callbackQuery(CITY_ACTION_PATTERN, createCityHandler(weatherService))

  return { composer }
}
