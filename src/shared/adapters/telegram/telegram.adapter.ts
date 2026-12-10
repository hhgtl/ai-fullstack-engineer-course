import { GrammyError, InlineKeyboard, type Api } from 'grammy'
import { PhotoRejectedError } from '../../ports/messenger.errors.js'
import type { MessageButton, Messenger, SendMessageOptions } from '../../ports/messenger.port.js'
import { TELEGRAM_BAD_REQUEST, TELEGRAM_MAX_CALLBACK_DATA_BYTES } from './telegram.constants.js'

export class TelegramMessenger implements Messenger {
  constructor(private readonly api: Api) {}

  async sendMessage(chatId: number, text: string, options: SendMessageOptions = {}): Promise<void> {
    await this.api.sendMessage(
      chatId,
      text,
      options.buttons ? { reply_markup: toInlineKeyboard(options.buttons) } : undefined,
    )
  }

  async sendPhoto(chatId: number, photoUrl: string): Promise<void> {
    try {
      // Telegram downloads the image from the URL itself.
      await this.api.sendPhoto(chatId, photoUrl)
    } catch (err) {
      // 400 means Telegram refused the photo: it could not download it, or it is too big or not an image.
      if (err instanceof GrammyError && err.error_code === TELEGRAM_BAD_REQUEST) {
        throw new PhotoRejectedError({ cause: err })
      }
      throw err
    }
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
