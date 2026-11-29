import { InlineKeyboard, type Api } from 'grammy'
import type { MessageButton, Messenger, SendMessageOptions } from '../../ports/messenger.port.js'

// Telegram limits callback_data to 64 bytes.
const MAX_ACTION_BYTES = 64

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
        if (Buffer.byteLength(action, 'utf8') > MAX_ACTION_BYTES) {
          throw new Error(`Button action exceeds ${MAX_ACTION_BYTES} bytes: ${action}`)
        }
        return InlineKeyboard.text(text, action)
      }),
    ),
  )
}
