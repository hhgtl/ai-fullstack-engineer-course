import { z } from 'zod'

// Response of GET /joke/<category>. On failure JokeAPI responds with { error: true, message },
// which fails this schema.
export const jokeApiResponseSchema = z.discriminatedUnion('type', [
  z.object({ error: z.literal(false), type: z.literal('single'), joke: z.string().min(1) }),
  z.object({ error: z.literal(false), type: z.literal('twopart'), setup: z.string().min(1), delivery: z.string().min(1) }),
])
