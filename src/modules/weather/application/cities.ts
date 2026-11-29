export type City = {
  id: string
  name: string
  latitude: number
  longitude: number
}

export const CITY_TIME_ZONE = 'Europe/Kyiv'

// Kyiv first, then regional centres in Ukrainian alphabetical order.
export const CITIES: readonly City[] = [
  { id: 'kyiv', name: 'Київ', latitude: 50.4501, longitude: 30.5234 },
  { id: 'vinnytsia', name: 'Вінниця', latitude: 49.2331, longitude: 28.4682 },
  { id: 'dnipro', name: 'Дніпро', latitude: 48.4647, longitude: 35.0462 },
  { id: 'zhytomyr', name: 'Житомир', latitude: 50.2547, longitude: 28.6587 },
  { id: 'zaporizhzhia', name: 'Запоріжжя', latitude: 47.8388, longitude: 35.1396 },
  { id: 'ivano-frankivsk', name: 'Івано-Франківськ', latitude: 48.9226, longitude: 24.7111 },
  { id: 'kropyvnytskyi', name: 'Кропивницький', latitude: 48.5079, longitude: 32.2623 },
  { id: 'lutsk', name: 'Луцьк', latitude: 50.7472, longitude: 25.3254 },
  { id: 'lviv', name: 'Львів', latitude: 49.8397, longitude: 24.0297 },
  { id: 'mykolaiv', name: 'Миколаїв', latitude: 46.975, longitude: 31.9946 },
  { id: 'odesa', name: 'Одеса', latitude: 46.4825, longitude: 30.7233 },
  { id: 'poltava', name: 'Полтава', latitude: 49.5883, longitude: 34.5514 },
  { id: 'rivne', name: 'Рівне', latitude: 50.6199, longitude: 26.2516 },
  { id: 'sumy', name: 'Суми', latitude: 50.9077, longitude: 34.7981 },
  { id: 'ternopil', name: 'Тернопіль', latitude: 49.5535, longitude: 25.5948 },
  { id: 'uzhhorod', name: 'Ужгород', latitude: 48.6208, longitude: 22.2879 },
  { id: 'kharkiv', name: 'Харків', latitude: 49.9935, longitude: 36.2304 },
  { id: 'kherson', name: 'Херсон', latitude: 46.6354, longitude: 32.6169 },
  { id: 'khmelnytskyi', name: 'Хмельницький', latitude: 49.4229, longitude: 26.9871 },
  { id: 'cherkasy', name: 'Черкаси', latitude: 49.4444, longitude: 32.0598 },
  { id: 'chernivtsi', name: 'Чернівці', latitude: 48.2915, longitude: 25.9403 },
  { id: 'chernihiv', name: 'Чернігів', latitude: 51.4982, longitude: 31.2893 },
]

export function findCity(id: string): City | undefined {
  return CITIES.find((city) => city.id === id)
}
