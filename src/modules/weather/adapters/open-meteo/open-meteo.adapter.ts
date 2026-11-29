import { z } from 'zod'
import type {
  DailyForecast,
  Forecast,
  ForecastLocation,
  WeatherCondition,
  WeatherForecast,
} from '../../application/ports/weather-forecast.port.js'
import { WeatherUnavailableError } from '../../application/weather.errors.js'

// Free for non-commercial use, no API key. Data is CC BY 4.0, so attribution is required.
const API_URL = 'https://api.open-meteo.com/v1/forecast'
const SOURCE = 'Open-Meteo'
const FORECAST_DAYS = 3
const CACHE_TTL_MS = 15 * 60 * 1000
const REQUEST_TIMEOUT_MS = 5_000

const responseSchema = z.object({
  current: z.object({
    temperature_2m: z.number(),
    apparent_temperature: z.number(),
    weather_code: z.number().int(),
    wind_speed_10m: z.number(),
  }),
  daily: z.object({
    time: z.array(z.string()),
    weather_code: z.array(z.number().int()),
    temperature_2m_min: z.array(z.number()),
    temperature_2m_max: z.array(z.number()),
    precipitation_probability_max: z.array(z.number().nullable()),
  }),
})

type OpenMeteoResponse = z.infer<typeof responseSchema>

export class OpenMeteoWeatherForecast implements WeatherForecast {
  private readonly cache = new Map<string, { forecast: Forecast; expiresAt: number }>()
  private readonly pending = new Map<string, Promise<Forecast>>()

  async getForecast(location: ForecastLocation): Promise<Forecast> {
    const key = `${location.latitude},${location.longitude},${location.timeZone}`

    const cached = this.cache.get(key)
    if (cached && cached.expiresAt > Date.now()) {
      return cached.forecast
    }

    // Concurrent requests for the same location share a single fetch.
    let request = this.pending.get(key)
    if (!request) {
      request = this.fetchForecast(location)
        .then((forecast) => {
          this.cache.set(key, { forecast, expiresAt: Date.now() + CACHE_TTL_MS })
          return forecast
        })
        .finally(() => this.pending.delete(key))
      this.pending.set(key, request)
    }
    return request
  }

  private async fetchForecast({ latitude, longitude, timeZone }: ForecastLocation): Promise<Forecast> {
    const url = new URL(API_URL)
    url.search = new URLSearchParams({
      latitude: String(latitude),
      longitude: String(longitude),
      current: 'temperature_2m,apparent_temperature,weather_code,wind_speed_10m',
      daily: 'weather_code,temperature_2m_min,temperature_2m_max,precipitation_probability_max',
      timezone: timeZone,
      forecast_days: String(FORECAST_DAYS),
      wind_speed_unit: 'ms',
    }).toString()

    let body: unknown
    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS) })
      if (!response.ok) {
        throw new Error(`Unexpected HTTP status ${response.status}`)
      }
      body = await response.json()
    } catch (err) {
      throw new WeatherUnavailableError({ cause: err })
    }

    const parsed = responseSchema.safeParse(body)
    if (!parsed.success) {
      throw new WeatherUnavailableError({ cause: parsed.error })
    }

    return {
      current: {
        temperature: parsed.data.current.temperature_2m,
        feelsLike: parsed.data.current.apparent_temperature,
        condition: toCondition(parsed.data.current.weather_code),
        windSpeed: parsed.data.current.wind_speed_10m,
      },
      days: toDays(parsed.data.daily),
      source: SOURCE,
    }
  }
}

function toDays(daily: OpenMeteoResponse['daily']): DailyForecast[] {
  return daily.time.map((date, i) => {
    const code = daily.weather_code[i]
    const min = daily.temperature_2m_min[i]
    const max = daily.temperature_2m_max[i]
    if (code === undefined || min === undefined || max === undefined) {
      throw new WeatherUnavailableError({ cause: new Error('Daily arrays have different lengths') })
    }

    return {
      date,
      minTemperature: min,
      maxTemperature: max,
      condition: toCondition(code),
      precipitationProbability: daily.precipitation_probability_max[i] ?? null,
    }
  })
}

// WMO weather interpretation codes, see https://open-meteo.com/en/docs
function toCondition(code: number): WeatherCondition {
  if (code === 0) return 'clear'
  if (code === 1) return 'mostly-clear'
  if (code === 2) return 'partly-cloudy'
  if (code === 3) return 'overcast'
  if (code === 45 || code === 48) return 'fog'
  if (code >= 51 && code <= 55) return 'drizzle'
  if (code === 56 || code === 57 || code === 66 || code === 67) return 'freezing-rain'
  if (code >= 61 && code <= 65) return 'rain'
  if (code >= 71 && code <= 77) return 'snow'
  if (code >= 80 && code <= 82) return 'rain-showers'
  if (code === 85 || code === 86) return 'snow-showers'
  if (code === 95 || code === 96 || code === 99) return 'thunderstorm'
  return 'unknown'
}
