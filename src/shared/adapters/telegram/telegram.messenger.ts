import type { Api } from 'grammy'
import type { Messenger } from '../../ports/messenger.port.js'

export class TelegramMessenger implements Messenger {
  constructor(private readonly api: Api) {}

  async sendMessage(chatId: number, text: string): Promise<void> {
    await this.api.sendMessage(chatId, text)
  }
}
