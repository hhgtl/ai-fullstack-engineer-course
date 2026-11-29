export type ForecastLocation = {
  latitude: number
  longitude: number
  // IANA time zone used for "today" and daily boundaries, e.g. "Europe/Kyiv".
  timeZone: string
}

export type WeatherCondition =
  | 'clear'
  | 'mostly-clear'
  | 'partly-cloudy'
  | 'overcast'
  | 'fog'
  | 'drizzle'
  | 'rain'
  | 'freezing-rain'
  | 'snow'
  | 'rain-showers'
  | 'snow-showers'
  | 'thunderstorm'
  | 'unknown'

export type CurrentWeather = {
  temperature: number // °C
  feelsLike: number // °C
  condition: WeatherCondition
  windSpeed: number // m/s
}

export type DailyForecast = {
  date: string // YYYY-MM-DD in the location's time zone
  minTemperature: number // °C
  maxTemperature: number // °C
  condition: WeatherCondition
  precipitationProbability: number | null // %
}

export type Forecast = {
  current: CurrentWeather
  // Starts with today.
  days: DailyForecast[]
  // Forecast provider shown to users; some providers require attribution.
  source: string
}

// Outbound port for weather forecasts.
// Throws WeatherUnavailableError when the forecast cannot be fetched.
export interface WeatherForecast {
  getForecast(location: ForecastLocation): Promise<Forecast>
}
