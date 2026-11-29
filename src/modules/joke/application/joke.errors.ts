export class JokesUnavailableError extends Error {
  constructor(options?: ErrorOptions) {
    super('Jokes are unavailable', options)
    this.name = 'JokesUnavailableError'
  }
}
