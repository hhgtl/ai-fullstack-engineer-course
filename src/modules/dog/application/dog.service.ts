import { PhotoRejectedError } from '../../../shared/ports/messenger.errors.js'
import type { Messenger } from '../../../shared/ports/messenger.port.js'
import { DogPhotosUnavailableError } from './dog.errors.js'
import type { DogPhotos } from './ports/dog-photos.port.js'

export type SendRandomPhotoInput = {
  chatId: number
}

export class DogService {
  constructor(
    private readonly messenger: Messenger,
    private readonly dogPhotos: DogPhotos,
  ) {}

  async sendRandomPhoto({ chatId }: SendRandomPhotoInput): Promise<void> {
    let photoUrl: string
    try {
      photoUrl = await this.dogPhotos.getRandomPhotoUrl()
    } catch (err) {
      if (err instanceof DogPhotosUnavailableError) {
        await this.messenger.sendMessage(chatId, 'Не вдалося отримати фото собаки, спробуй пізніше.')
        return
      }
      throw err
    }

    try {
      await this.messenger.sendPhoto(chatId, photoUrl)
    } catch (err) {
      if (err instanceof PhotoRejectedError) {
        await this.messenger.sendMessage(chatId, 'Не вдалося надіслати фото, спробуй ще раз.')
        return
      }
      throw err
    }
  }
}
