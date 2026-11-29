import type { z } from 'zod'
import type { Forecast } from '../../application/ports/weather-forecast.port.js'
import type { openMeteoResponseSchema } from './open-meteo.schema.js'

export type OpenMeteoResponse = z.infer<typeof openMeteoResponseSchema>

export type OpenMeteoDaily = OpenMeteoResponse['daily']

export type CachedForecast = {
  forecast: Forecast
  expiresAt: number
}
