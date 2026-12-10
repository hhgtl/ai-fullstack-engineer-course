import { z } from 'zod'

// Response of GET /breeds/image/random: { message: <image URL>, status: "success" }.
// Only https URLs are accepted: Telegram downloads the photo from this URL itself.
export const dogCeoResponseSchema = z.object({
  status: z.literal('success'),
  message: z.url({ protocol: /^https$/ }),
})
