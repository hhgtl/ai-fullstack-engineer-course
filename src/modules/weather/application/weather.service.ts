import type { MessageButton, Messenger } from '../../../shared/ports/messenger.port.js'
import { CITIES, CITY_TIME_ZONE, findCity } from './cities.js'
import type { DailyForecast, Forecast, WeatherCondition, WeatherForecast } from './ports/weather-forecast.port.js'
import { toCityAction } from './weather.actions.js'
import { WeatherUnavailableError } from './weather.errors.js'

export type SendCityMenuInput = {
  chatId: number
}

export type SendForecastInput = {
  chatId: number
  cityId: string
}

const BUTTONS_PER_ROW = 3
// Lower chances are noise, so they are not shown.
const MIN_PRECIPITATION_PROBABILITY = 20

const CONDITION_TEXT: Record<WeatherCondition, string | null> = {
  clear: 'ясно ☀️',
  'mostly-clear': 'переважно ясно 🌤',
  'partly-cloudy': 'мінлива хмарність ⛅️',
  overcast: 'хмарно ☁️',
  fog: 'туман 🌫',
  drizzle: 'мряка 🌦',
  rain: 'дощ 🌧',
  'freezing-rain': 'крижаний дощ 🧊',
  snow: 'сніг 🌨',
  'rain-showers': 'злива 🌧',
  'snow-showers': 'снігопад ❄️',
  thunderstorm: 'гроза ⛈',
  unknown: null,
}

const currentTemperatureFormat = new Intl.NumberFormat('uk-UA', { maximumFractionDigits: 1, signDisplay: 'exceptZero' })
const dailyTemperatureFormat = new Intl.NumberFormat('uk-UA', { maximumFractionDigits: 0, signDisplay: 'exceptZero' })
const windFormat = new Intl.NumberFormat('uk-UA', { maximumFractionDigits: 1 })
// Dates are calendar days ("YYYY-MM-DD"), so they are formatted as UTC noon to avoid shifting the day.
const dayFormat = new Intl.DateTimeFormat('uk-UA', { weekday: 'short', day: 'numeric', month: 'long', timeZone: 'UTC' })

export class WeatherService {
  constructor(
    private readonly messenger: Messenger,
    private readonly weatherForecast: WeatherForecast,
  ) {}

  async sendCityMenu({ chatId }: SendCityMenuInput): Promise<void> {
    const buttons = CITIES.map((city): MessageButton => ({ text: city.name, action: toCityAction(city.id) }))
    await this.messenger.sendMessage(chatId, 'Обери місто:', { buttons: chunk(buttons, BUTTONS_PER_ROW) })
  }

  async sendForecast({ chatId, cityId }: SendForecastInput): Promise<void> {
    await this.messenger.sendMessage(chatId, await this.buildForecastReply(cityId))
  }

  private async buildForecastReply(cityId: string): Promise<string> {
    const city = findCity(cityId)
    if (!city) {
      return 'Не знаю такого міста. Обери місто ще раз: /weather'
    }

    try {
      const forecast = await this.weatherForecast.getForecast({
        latitude: city.latitude,
        longitude: city.longitude,
        timeZone: CITY_TIME_ZONE,
      })
      return formatForecast(city.name, forecast, CITY_TIME_ZONE)
    } catch (err) {
      if (err instanceof WeatherUnavailableError) {
        return 'Не вдалося отримати прогноз, спробуй пізніше.'
      }
      throw err
    }
  }
}

function formatForecast(cityName: string, { current, days, source }: Forecast, timeZone: string): string {
  const today = toCalendarDate(new Date(), timeZone)
  const tomorrow = addDays(today, 1)

  const currentLine = joinParts([
    `Зараз: ${currentTemperatureFormat.format(current.temperature)}° (відчувається як ${currentTemperatureFormat.format(current.feelsLike)}°)`,
    CONDITION_TEXT[current.condition],
    `вітер ${windFormat.format(current.windSpeed)} м/с`,
  ])

  const dayLines = days
    // A cached forecast may still contain yesterday right after midnight.
    .filter((day) => day.date >= today)
    .map((day) => formatDay(day, dayLabel(day.date, today, tomorrow)))

  return [`Погода: ${cityName}`, '', currentLine, '', ...dayLines, '', `Дані: ${source}`].join('\n')
}

function formatDay(day: DailyForecast, label: string): string {
  const range = `${dailyTemperatureFormat.format(day.minTemperature)}…${dailyTemperatureFormat.format(day.maxTemperature)}°`
  const precipitation =
    day.precipitationProbability !== null && day.precipitationProbability >= MIN_PRECIPITATION_PROBABILITY
      ? `опади ${day.precipitationProbability}%`
      : null

  return `${label}: ${joinParts([range, CONDITION_TEXT[day.condition], precipitation])}`
}

function dayLabel(date: string, today: string, tomorrow: string): string {
  if (date === today) return 'Сьогодні'
  if (date === tomorrow) return 'Завтра'
  const formatted = dayFormat.format(new Date(`${date}T12:00:00Z`))
  return formatted.charAt(0).toUpperCase() + formatted.slice(1)
}

function joinParts(parts: (string | null)[]): string {
  return parts.filter((part) => part !== null).join(', ')
}

// "YYYY-MM-DD" of the given moment in the given time zone.
function toCalendarDate(moment: Date, timeZone: string): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(moment)
}

function addDays(date: string, days: number): string {
  const moment = new Date(`${date}T12:00:00Z`)
  moment.setUTCDate(moment.getUTCDate() + days)
  return moment.toISOString().slice(0, 10)
}

// The incomplete row goes first, so Kyiv gets its own row on top instead of a lone button at the bottom.
function chunk<T>(items: T[], size: number): T[][] {
  const rows: T[][] = []
  const firstRowSize = items.length % size
  if (firstRowSize > 0) {
    rows.push(items.slice(0, firstRowSize))
  }
  for (let i = firstRowSize; i < items.length; i += size) {
    rows.push(items.slice(i, i + size))
  }
  return rows
}
