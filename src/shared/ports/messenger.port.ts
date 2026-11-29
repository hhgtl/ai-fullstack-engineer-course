// Outbound port: the application sends messages through it
// without knowing which messenger or library sits behind it.
export interface Messenger {
  sendMessage(chatId: number, text: string): Promise<void>
}
