import { z } from 'zod'

// Response of GET /v6/latest/USD.
export const erApiResponseSchema = z.object({
  result: z.literal('success'),
  time_last_update_unix: z.number(),
  rates: z.record(z.string(), z.number()),
})
