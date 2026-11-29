import type { Messenger } from '../../../shared/ports/messenger.port.js'

export type GreetInput = {
  chatId: number
  firstName?: string
}

export type EchoInput = {
  chatId: number
  text: string
}

export class GreetingService {
  constructor(private readonly messenger: Messenger) {}

  async greet({ chatId, firstName }: GreetInput): Promise<void> {
    const name = firstName?.trim()
    const text = name ? `Привіт, ${name}! Напиши мені щось, і я повторю.` : 'Привіт! Напиши мені щось, і я повторю.'

    await this.messenger.sendMessage(chatId, text)
  }

  async echo({ chatId, text }: EchoInput): Promise<void> {
    await this.messenger.sendMessage(chatId, text)
  }
}
