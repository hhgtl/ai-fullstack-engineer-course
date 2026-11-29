import { z } from 'zod'

// Response of GET /v1/forecast with the fields from OPEN_METEO_CURRENT_FIELDS and OPEN_METEO_DAILY_FIELDS.
export const openMeteoResponseSchema = z.object({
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
