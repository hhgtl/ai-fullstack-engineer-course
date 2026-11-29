import { ExchangeRatesUnavailableError, UnsupportedCurrencyError } from '../../application/currency.errors.js'
import type { ExchangeRate, ExchangeRates } from '../../application/ports/exchange-rates.port.js'
import { ER_API_CACHE_TTL_MS, ER_API_REQUEST_TIMEOUT_MS, ER_API_SOURCE, ER_API_URL } from './er-api.constants.js'
import { erApiResponseSchema } from './er-api.schema.js'
import type { CachedRatesTable, RatesTable } from './er-api.types.js'

// Fetches one USD-based table and derives any pair as a cross rate: rates[to] / rates[from].
export class ErApiExchangeRates implements ExchangeRates {
  private cache?: CachedRatesTable
  private pending?: Promise<RatesTable>

  async getRate(from: string, to: string): Promise<ExchangeRate> {
    const { rates, updatedAt } = await this.getTable()

    const fromRate = rates[from]
    if (!fromRate || fromRate <= 0) throw new UnsupportedCurrencyError(from)

    const toRate = rates[to]
    if (!toRate || toRate <= 0) throw new UnsupportedCurrencyError(to)

    return { rate: toRate / fromRate, updatedAt, source: ER_API_SOURCE }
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
      const response = await fetch(ER_API_URL, { signal: AbortSignal.timeout(ER_API_REQUEST_TIMEOUT_MS) })
      if (!response.ok) {
        throw new Error(`Unexpected HTTP status ${response.status}`)
      }
      body = await response.json()
    } catch (err) {
      throw new ExchangeRatesUnavailableError({ cause: err })
    }

    const parsed = erApiResponseSchema.safeParse(body)
    if (!parsed.success) {
      throw new ExchangeRatesUnavailableError({ cause: parsed.error })
    }

    const table: RatesTable = {
      rates: parsed.data.rates,
      updatedAt: new Date(parsed.data.time_last_update_unix * 1000),
    }
    this.cache = { table, expiresAt: Date.now() + ER_API_CACHE_TTL_MS }
    return table
  }
}
