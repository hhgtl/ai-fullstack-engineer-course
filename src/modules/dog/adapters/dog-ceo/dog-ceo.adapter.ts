import { DogPhotosUnavailableError } from '../../application/dog.errors.js'
import type { DogPhotos } from '../../application/ports/dog-photos.port.js'
import { DOG_CEO_RANDOM_IMAGE_URL, DOG_CEO_REQUEST_TIMEOUT_MS } from './dog-ceo.constants.js'
import { dogCeoResponseSchema } from './dog-ceo.schema.js'

// Not cached: every call should return a new random photo.
export class DogCeoDogPhotos implements DogPhotos {
  async getRandomPhotoUrl(): Promise<string> {
    let body: unknown
    try {
      const response = await fetch(DOG_CEO_RANDOM_IMAGE_URL, { signal: AbortSignal.timeout(DOG_CEO_REQUEST_TIMEOUT_MS) })
      if (!response.ok) {
        throw new Error(`Unexpected HTTP status ${response.status}`)
      }
      body = await response.json()
    } catch (err) {
      throw new DogPhotosUnavailableError({ cause: err })
    }

    const parsed = dogCeoResponseSchema.safeParse(body)
    if (!parsed.success) {
      throw new DogPhotosUnavailableError({ cause: parsed.error })
    }

    return parsed.data.message
  }
}
