// A choice shown under a message. `action` comes back to the bot when the user picks it.
export type MessageButton = {
  text: string
  action: string
}

export type SendMessageOptions = {
  // Rows of buttons.
  buttons?: MessageButton[][]
}

// Outbound port: the application sends messages through it
// without knowing which messenger or library sits behind it.
export interface Messenger {
  sendMessage(chatId: number, text: string, options?: SendMessageOptions): Promise<void>
}
