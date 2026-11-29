export class WeatherUnavailableError extends Error {
  constructor(options?: ErrorOptions) {
    super('Weather forecast is unavailable', options)
    this.name = 'WeatherUnavailableError'
  }
}
