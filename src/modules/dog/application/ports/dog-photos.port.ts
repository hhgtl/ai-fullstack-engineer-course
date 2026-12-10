// Outbound port for dog photos.
// Throws DogPhotosUnavailableError when a photo cannot be fetched.
export interface DogPhotos {
  // URL of a new random dog photo on every call.
  getRandomPhotoUrl(): Promise<string>
}
