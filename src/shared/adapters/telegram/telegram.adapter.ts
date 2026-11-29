import { InlineKeyboard, type Api } from 'grammy'
import type { MessageButton, Messenger, SendMessageOptions } from '../../ports/messenger.port.js'
import { TELEGRAM_MAX_CALLBACK_DATA_BYTES } from './telegram.constants.js'

export class TelegramMessenger implements Messenger {
  constructor(private readonly api: Api) {}

  async sendMessage(chatId: number, text: string, options: SendMessageOptions = {}): Promise<void> {
    await this.api.sendMessage(
      chatId,
      text,
      options.buttons ? { reply_markup: toInlineKeyboard(options.buttons) } : undefined,
    )
  }
}

// Buttons become an inline keyboard; a press arrives as a callback_query with data = action.
function toInlineKeyboard(rows: MessageButton[][]): InlineKeyboard {
  return InlineKeyboard.from(
    rows.map((row) =>
      row.map(({ text, action }) => {
        if (Buffer.byteLength(action, 'utf8') > TELEGRAM_MAX_CALLBACK_DATA_BYTES) {
          throw new Error(`Button action exceeds ${TELEGRAM_MAX_CALLBACK_DATA_BYTES} bytes: ${action}`)
        }
        return InlineKeyboard.text(text, action)
      }),
    ),
  )
}
