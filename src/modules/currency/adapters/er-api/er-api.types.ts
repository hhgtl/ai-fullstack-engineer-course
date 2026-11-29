export type RatesTable = {
  // Units of each currency per 1 USD.
  rates: Record<string, number>
  updatedAt: Date
}

export type CachedRatesTable = {
  table: RatesTable
  expiresAt: number
}
