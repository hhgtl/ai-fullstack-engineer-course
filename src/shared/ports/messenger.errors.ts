// Thrown by Messenger.sendPhoto when the messenger refused the photo,
// e.g. it could not download the image from the given URL.
export class PhotoRejectedError extends Error {
  constructor(options?: ErrorOptions) {
    super('Photo was rejected by the messenger', options)
    this.name = 'PhotoRejectedError'
  }
}
