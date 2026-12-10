# Feature: команда /dog — випадкове фото собаки

**Статус:** done
**Реалізує:** [UC-DOG-01](../use-cases/UC-DOG-01-random-photo.md) (потоки: основний, 1a, 1b, 2a, 3a)

## Контекст

Курсове ТЗ [04-dog.md](../../course/04-dog.md) просить додати в бота команду `/dog`, яка надсилає випадкове фото собаки через Dog CEO API. ТЗ написане для еталонного бота курсу, тому тут воно адаптоване під наш:

- тексти українською, у стилі наших інших помилок (без емодзі);
- FR-3 і FR-4 з ТЗ (привітання й відповідь за замовчуванням зі списком команд) не застосовуються: наш бот вітається й повторює текст, а список команд користувач бачить у меню Telegram. Тому `/dog` додається в меню команд;
- адреса Dog CEO лишається константою адаптера, як в інших адаптерах, а не змінною середовища.

## Скоуп

**Входить:**
- команда `/dog`, у тому числі `/dog@<ім'я_бота>` і з будь-якими словами після команди;
- новий модуль `dog` з адаптером Dog CEO;
- надсилання фото за URL: новий метод у спільному порті `Messenger`;
- дві помилки: сервіс фото недоступний і Telegram відхилив фото;
- `/dog` у меню команд (`pnpm webhook:set`);
- Dog CEO на C4-діаграмах у `docs/architecture.md`.

**Не входить (non-goals):**
- фото за породою (`/dog husky`): слова після команди ігноруються, породи можна додати окремою спекою;
- автоматична повторна спроба з іншим фото, якщо Telegram відхилив перше: користувач просто отримує помилку;
- завантаження картинки ботом і відправка файлом: Telegram сам завантажує фото за URL;
- підпис до фото, кнопка «ще одне фото», індикатор «надсилає фото…»;
- кешування фото й обмеження частоти запитів від користувача;
- зміни привітання, відповіді за замовчуванням і команд `/convert`, `/weather`, `/joke`.

## Сценарії

1. Користувач надсилає `/dog` → бот запитує Dog CEO і надсилає фото в той самий чат.
   Запит до Dog CEO: `GET https://dog.ceo/api/breeds/image/random`
   Відповідь:
   ```json
   {"message":"https://images.dog.ceo/breeds/mudhol-indian/indian-mudhol.jpg","status":"success"}
   ```
   Бот викликає Telegram `sendPhoto` з `photo` = значення `message`, без `caption`.
2. Користувач надсилає `/dog пожалуйста` → те саме, що в сценарії 1.
3. Dog CEO недоступний, відповів не 2xx, `status` не `success` або `message` не `https://`-адреса → бот надсилає текст «Не вдалося отримати фото собаки, спробуй пізніше.»
4. Telegram відповів на `sendPhoto` помилкою 400 (наприклад, не зміг завантажити картинку за URL) → бот надсилає текст «Не вдалося надіслати фото, спробуй ще раз.»

## Технічний контекст

- **Новий модуль** `src/modules/dog/`, за зразком `src/modules/joke/`:
  - `application/ports/dog-photos.port.ts`: порт `DogPhotos` з методом `getRandomPhotoUrl(): Promise<string>`; кидає `DogPhotosUnavailableError`;
  - `application/dog.errors.ts`: `DogPhotosUnavailableError`;
  - `application/dog.service.ts`: `DogService.sendRandomPhoto({ chatId })` бере URL через порт `DogPhotos` і надсилає його через `Messenger.sendPhoto`; на `DogPhotosUnavailableError` і `PhotoRejectedError` надсилає відповідний текст, інші помилки прокидає далі;
  - `presentation/dog.handler.ts`: `createDogHandler(dogService)` передає в сервіс тільки `chatId`;
  - `adapters/dog-ceo/`: `dog-ceo.adapter.ts` (клас `DogCeoDogPhotos`), `dog-ceo.constants.ts` (`DOG_CEO_RANDOM_IMAGE_URL`, `DOG_CEO_REQUEST_TIMEOUT_MS = 5_000`), `dog-ceo.schema.ts` (`dogCeoResponseSchema`: `status` — літерал `success`, `message` — URL з протоколом `https`); `dog-ceo.types.ts` не потрібен: адаптер повертає рядок і не використовує тип відповіді;
  - `dog.module.ts`: `createDogModule({ messenger })` повертає `{ composer }` з `composer.command('dog', ...)`.
- **Спільний порт** `src/shared/ports/messenger.port.ts`: новий метод `sendPhoto(chatId: number, photoUrl: string): Promise<void>`. Якщо Telegram відхилив фото, метод кидає `PhotoRejectedError` з нового файлу `src/shared/ports/messenger.errors.ts`.
- **Спільний адаптер** `src/shared/adapters/telegram/telegram.adapter.ts`: `TelegramMessenger.sendPhoto` викликає `api.sendPhoto(chatId, photoUrl)`; `GrammyError` з `error_code` 400 (`TELEGRAM_BAD_REQUEST` у `telegram.constants.ts`) перетворює на `PhotoRejectedError`, решту помилок прокидає без змін.
- **Зв'язування** `src/container.ts`: `createDogModule({ messenger })` додається в `registerModules` перед `greeting`, бо `greeting` відповідає на будь-який текст.
- **Меню команд** `scripts/set-webhook.mjs`: у `BOT_COMMANDS` додається `{ command: 'dog', description: 'Випадкове фото собаки' }`.
- **Документація** `docs/architecture.md`: Dog CEO додається на діаграми контексту й контейнерів, модуль `dog` — на діаграму компонентів.
- API: нових HTTP-ендпоінтів немає.
- Зміни в БД: — (бази немає).

## Edge cases

- Dog CEO не відповів за 5 с → помилка «Не вдалося отримати фото собаки…».
- Dog CEO повернув не JSON або JSON без `message` → та сама помилка.
- `message` — посилання `http://` або не посилання → та сама помилка: на `http`-адресу Telegram може не завантажити картинку.
- Telegram не зміг завантажити картинку за URL (завелика, недоступна, неправильний тип) → Telegram повертає 400 → «Не вдалося надіслати фото, спробуй ще раз.»
- Telegram повернув не 400 (403 — користувач заблокував бота, 429 — забагато запитів, мережева помилка) → помилка не перехоплюється сервісом і логується в `bot.catch`; відповісти користувачу в такому разі неможливо.
- Два `/dog` підряд → два незалежні запити до Dog CEO; фото зазвичай різні, але Dog CEO може повторити.

## Обмеження

- Без нових залежностей.
- Не змінювати існуючі публічні ендпоінти (`/health`, `/telegram/webhook`).
- Не змінювати поведінку `/start`, `/convert`, `/weather`, `/joke` і відповіді за замовчуванням.
- Нових змінних середовища немає.
- `pnpm typecheck` і `pnpm build` проходять.

## Acceptance criteria

- [ ] Given бот запущений і Dog CEO доступний, when користувач надсилає `/dog`, then в чаті з'являється одне фото (картинка, не посилання) без підпису.
- [ ] Given бот запущений, when користувач надсилає `/dog` двічі підряд, then бот надсилає два фото, кожне — результат окремого запиту до Dog CEO.
- [ ] Given бот у групі, when користувач надсилає `/dog@<ім'я_бота>`, then бот надсилає фото.
- [ ] Given бот запущений, when користувач надсилає `/dog пожалуйста`, then бот надсилає фото, як на `/dog`.
- [ ] Given у `DOG_CEO_RANDOM_IMAGE_URL` локально підставлено неіснуючий домен, when користувач надсилає `/dog`, then не пізніше ніж за 6 с бот відповідає «Не вдалося отримати фото собаки, спробуй пізніше.», а `/joke` після цього працює.
- [ ] Given адаптер Dog CEO локально повертає `https://example.com/not-an-image.txt`, when користувач надсилає `/dog`, then бот відповідає «Не вдалося надіслати фото, спробуй ще раз.»
- [ ] Given виконано `pnpm webhook:set <url>`, when користувач відкриває меню команд, then у ньому є `/dog` з описом «Випадкове фото собаки».
- [ ] Given бот запущений, when користувач надсилає `/start`, `/joke`, `/weather`, `/convert 10 usd eur` або `привіт`, then відповіді такі самі, як до зміни.
- Тести: — у проєкті немає тестів, перевірка вручну за критеріями вище.

## Відкриті питання

—
