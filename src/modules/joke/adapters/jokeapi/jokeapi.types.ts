import type { z } from 'zod'
import type { jokeApiResponseSchema } from './jokeapi.schema.js'

export type JokeApiResponse = z.infer<typeof jokeApiResponseSchema>
