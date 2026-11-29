export type ConvertCommand = {
  amount: number
  from: string
  to: string
}

export type ParseConvertCommandResult =
  | { ok: true; command: ConvertCommand }
  | { ok: false; error: 'format' | 'amount' }

const CURRENCY_CODE_PATTERN = /^[A-Za-z]{3}$/
// Accepts both "100.5" and "100,5".
const AMOUNT_PATTERN = /^\d+(?:[.,]\d+)?$/

// Parses the arguments of "/convert <amount> <from> <to>", e.g. "100 USD UAH".
export function parseConvertCommand(input: string): ParseConvertCommandResult {
  const parts = input.trim().split(/\s+/).filter(Boolean)
  if (parts.length !== 3) {
    return { ok: false, error: 'format' }
  }

  const [rawAmount, rawFrom, rawTo] = parts as [string, string, string]
  if (!CURRENCY_CODE_PATTERN.test(rawFrom) || !CURRENCY_CODE_PATTERN.test(rawTo)) {
    return { ok: false, error: 'format' }
  }

  const amount = AMOUNT_PATTERN.test(rawAmount) ? Number(rawAmount.replace(',', '.')) : Number.NaN
  if (!Number.isFinite(amount) || amount <= 0) {
    return { ok: false, error: 'amount' }
  }

  return {
    ok: true,
    command: { amount, from: rawFrom.toUpperCase(), to: rawTo.toUpperCase() },
  }
}
