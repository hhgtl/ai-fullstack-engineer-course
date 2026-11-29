import { z } from 'zod'
import { ExchangeRatesUnavailableError, UnsupportedCurrencyError } from '../../application/currency.errors.js'
import type { ExchangeRate, ExchangeRates } from '../../application/ports/exchange-rates.port.js'

// Free open-access endpoint, no API key. Rates are updated once a day.
const API_URL = 'https://open.er-api.com/v6/latest/USD'
// The free tier requires attribution.
const SOURCE = 'exchangerate-api.com'
const CACHE_TTL_MS = 60 * 60 * 1000
const REQUEST_TIMEOUT_MS = 5_000

const responseSchema = z.object({
  result: z.literal('success'),
  time_last_update_unix: z.number(),
  rates: z.record(z.string(), z.number()),
})

type RatesTable = {
  // Units of each currency per 1 USD.
  rates: Record<string, number>
  updatedAt: Date
}

// Fetches one USD-based table and derives any pair as a cross rate: rates[to] / rates[from].
export class ErApiExchangeRates implements ExchangeRates {
  private cache?: { table: RatesTable; expiresAt: number }
  private pending?: Promise<RatesTable>

  async getRate(from: string, to: string): Promise<ExchangeRate> {
    const { rates, updatedAt } = await this.getTable()

    const fromRate = rates[from]
    if (!fromRate || fromRate <= 0) throw new UnsupportedCurrencyError(from)

    const toRate = rates[to]
    if (!toRate || toRate <= 0) throw new UnsupportedCurrencyError(to)

    return { rate: toRate / fromRate, updatedAt, source: SOURCE }
  }

  private async getTable(): Promise<RatesTable> {
    if (this.cache && this.cache.expiresAt > Date.now()) {
      return this.cache.table
    }

    // Concurrent requests share a single fetch.
    this.pending ??= this.fetchTable().finally(() => {
      this.pending = undefined
    })
    return this.pending
  }

  private async fetchTable(): Promise<RatesTable> {
    let body: unknown
    try {
      const response = await fetch(API_URL, { signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS) })
      if (!response.ok) {
        throw new Error(`Unexpected HTTP status ${response.status}`)
      }
      body = await response.json()
    } catch (err) {
      throw new ExchangeRatesUnavailableError({ cause: err })
    }

    const parsed = responseSchema.safeParse(body)
    if (!parsed.success) {
      throw new ExchangeRatesUnavailableError({ cause: parsed.error })
    }

    const table: RatesTable = {
      rates: parsed.data.rates,
      updatedAt: new Date(parsed.data.time_last_update_unix * 1000),
    }
    this.cache = { table, expiresAt: Date.now() + CACHE_TTL_MS }
    return table
  }
}
