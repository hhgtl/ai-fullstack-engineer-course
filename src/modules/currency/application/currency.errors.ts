export class UnsupportedCurrencyError extends Error {
  constructor(readonly currency: string) {
    super(`Unsupported currency: ${currency}`)
    this.name = 'UnsupportedCurrencyError'
  }
}

export class ExchangeRatesUnavailableError extends Error {
  constructor(options?: ErrorOptions) {
    super('Exchange rates are unavailable', options)
    this.name = 'ExchangeRatesUnavailableError'
  }
}
