// Free for non-commercial use, no API key. Data is CC BY 4.0, so attribution is required.
export const OPEN_METEO_API_URL = 'https://api.open-meteo.com/v1/forecast'

export const OPEN_METEO_SOURCE = 'Open-Meteo'

export const OPEN_METEO_CURRENT_FIELDS = 'temperature_2m,apparent_temperature,weather_code,wind_speed_10m'

export const OPEN_METEO_DAILY_FIELDS = 'weather_code,temperature_2m_min,temperature_2m_max,precipitation_probability_max'

export const OPEN_METEO_FORECAST_DAYS = 3

export const OPEN_METEO_CACHE_TTL_MS = 15 * 60 * 1000

export const OPEN_METEO_REQUEST_TIMEOUT_MS = 5_000
