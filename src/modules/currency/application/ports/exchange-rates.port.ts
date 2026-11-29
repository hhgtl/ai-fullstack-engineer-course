export type ExchangeRate = {
  // How many units of `to` one unit of `from` is worth.
  rate: number
  updatedAt: Date
  // Rates provider shown to users; some providers require attribution.
  source: string
}

// Outbound port for exchange rates.
// Throws UnsupportedCurrencyError for unknown codes and
// ExchangeRatesUnavailableError when rates cannot be fetched.
export interface ExchangeRates {
  getRate(from: string, to: string): Promise<ExchangeRate>
}
