export class DogPhotosUnavailableError extends Error {
  constructor(options?: ErrorOptions) {
    super('Dog photos are unavailable', options)
    this.name = 'DogPhotosUnavailableError'
  }
}
