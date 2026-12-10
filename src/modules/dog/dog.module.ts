import { Composer } from 'grammy'
import type { Messenger } from '../../shared/ports/messenger.port.js'
import { DogCeoDogPhotos } from './adapters/dog-ceo/dog-ceo.adapter.js'
import { DogService } from './application/dog.service.js'
import { createDogHandler } from './presentation/dog.handler.js'

export type DogModuleDeps = {
  messenger: Messenger
}

// The only entry point of the module: other code must not import its internals.
export function createDogModule({ messenger }: DogModuleDeps) {
  // Only this module uses dog photos, so its adapter is created here, not in the container.
  const dogPhotos = new DogCeoDogPhotos()
  const dogService = new DogService(messenger, dogPhotos)

  const composer = new Composer()
  composer.command('dog', createDogHandler(dogService))

  return { composer }
}
