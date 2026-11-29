import { Composer } from 'grammy'
import type { Messenger } from '../../shared/ports/messenger.port.js'
import { ErApiExchangeRates } from './adapters/er-api/er-api.adapter.js'
import { CurrencyService } from './application/currency.service.js'
import { createConvertHandler } from './presentation/convert.handler.js'

export type CurrencyModuleDeps = {
  messenger: Messenger
}

// The only entry point of the module: other code must not import its internals.
export function createCurrencyModule({ messenger }: CurrencyModuleDeps) {
  // Only this module uses exchange rates, so its adapter is created here, not in the container.
  const exchangeRates = new ErApiExchangeRates()
  const currencyService = new CurrencyService(messenger, exchangeRates)

  const composer = new Composer()
  composer.command('convert', createConvertHandler(currencyService))

  return { composer }
}
