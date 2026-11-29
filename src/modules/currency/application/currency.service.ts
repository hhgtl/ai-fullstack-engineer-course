import type { Messenger } from '../../../shared/ports/messenger.port.js'
import { parseConvertCommand } from './convert-command.parser.js'
import { ExchangeRatesUnavailableError, UnsupportedCurrencyError } from './currency.errors.js'
import type { ExchangeRates } from './ports/exchange-rates.port.js'

export type ConvertInput = {
  chatId: number
  // Arguments after the command, e.g. "100 USD UAH".
  text: string
}

const USAGE = 'Формат: /convert 100 USD UAH'

const inputAmountFormat = new Intl.NumberFormat('uk-UA', { maximumFractionDigits: 6 })
const moneyFormat = new Intl.NumberFormat('uk-UA', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const smallMoneyFormat = new Intl.NumberFormat('uk-UA', { maximumSignificantDigits: 3 })
const rateFormat = new Intl.NumberFormat('uk-UA', { maximumSignificantDigits: 6 })
const dateFormat = new Intl.DateTimeFormat('uk-UA', { day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'UTC' })

// Two decimals for regular amounts, but keeps values below 0.01 (e.g. 0.000061) visible.
function formatMoney(value: number): string {
  return value >= 0.01 ? moneyFormat.format(value) : smallMoneyFormat.format(value)
}

export class CurrencyService {
  constructor(
    private readonly messenger: Messenger,
    private readonly exchangeRates: ExchangeRates,
  ) {}

  async convert({ chatId, text }: ConvertInput): Promise<void> {
    await this.messenger.sendMessage(chatId, await this.buildReply(text))
  }

  private async buildReply(text: string): Promise<string> {
    const parsed = parseConvertCommand(text)
    if (!parsed.ok) {
      return parsed.error === 'amount' ? `Сума має бути числом більше 0.\n${USAGE}` : USAGE
    }

    const { amount, from, to } = parsed.command

    try {
      const { rate, updatedAt, source } = await this.exchangeRates.getRate(from, to)

      return [
        `${inputAmountFormat.format(amount)} ${from} = ${formatMoney(amount * rate)} ${to}`,
        `Курс: 1 ${from} = ${rateFormat.format(rate)} ${to} (оновлено ${dateFormat.format(updatedAt)})`,
        `Курси: ${source}`,
      ].join('\n')
    } catch (err) {
      if (err instanceof UnsupportedCurrencyError) {
        return `Не знаю валюту ${err.currency}.`
      }
      if (err instanceof ExchangeRatesUnavailableError) {
        return 'Не вдалося отримати курси, спробуй пізніше.'
      }
      throw err
    }
  }
}
