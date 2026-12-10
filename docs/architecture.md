# Архітектура: C4-діаграми

Три рівні моделі C4: контекст системи, контейнери й компоненти. Рівень коду (класи й функції) не малюємо: його видно з самого коду, а правила описані в `CLAUDE.md`.

Кольори: темно-синій — люди, синій — наша система та її контейнери, блакитний — компоненти, сірий — зовнішні системи.

## 1. Контекст системи

Хто користується ботом і з якими зовнішніми системами він працює.

```mermaid
flowchart TB
  user(["<b>Користувач Telegram</b><br/>[Особа]<br/>Пише боту команди й натискає кнопки"])
  dev(["<b>Розробник</b><br/>[Особа]<br/>Запускає й налаштовує бота"])

  bot["<b>Telegram-бот</b><br/>[Програмна система]<br/>Вітається, конвертує валюту,<br/>показує погоду, жарти й фото собак"]

  telegram["<b>Telegram</b><br/>[Зовнішня система]<br/>Месенджер і Bot API"]
  rates["<b>ExchangeRate-API</b><br/>[Зовнішня система]<br/>open.er-api.com: курси валют"]
  meteo["<b>Open-Meteo</b><br/>[Зовнішня система]<br/>Прогноз погоди"]
  jokes["<b>JokeAPI</b><br/>[Зовнішня система]<br/>v2.jokeapi.dev: жарти"]
  dogs["<b>Dog CEO</b><br/>[Зовнішня система]<br/>dog.ceo: фото собак"]

  user -- "Пише команди,<br/>натискає кнопки" --> telegram
  telegram -- "Надсилає оновлення<br/>[вебхук, HTTPS/JSON]" --> bot
  bot -- "Надсилає відповіді<br/>[Bot API, HTTPS/JSON]" --> telegram
  bot -- "Бере курси<br/>[HTTPS/JSON]" --> rates
  bot -- "Бере прогноз<br/>[HTTPS/JSON]" --> meteo
  bot -- "Бере жарти<br/>[HTTPS/JSON]" --> jokes
  bot -- "Бере адреси фото<br/>[HTTPS/JSON]" --> dogs
  dev -- "Запускає, реєструє вебхук<br/>і меню команд" --> bot

  classDef person fill:#08427b,stroke:#052e56,color:#ffffff
  classDef system fill:#1168bd,stroke:#0b4884,color:#ffffff
  classDef external fill:#999999,stroke:#6b6b6b,color:#ffffff
  class user,dev person
  class bot system
  class telegram,rates,meteo,jokes,dogs external
```

- Користувач спілкується з ботом не напряму, а через Telegram: Telegram пересилає боту оновлення і показує його відповіді.
- Усі чотири API даних безкоштовні й працюють без ключа.
- Фото собак бот не завантажує сам: він передає Telegram адресу картинки з Dog CEO, і Telegram завантажує її напряму.

## 2. Контейнери

З яких частин, що запускаються окремо, складається бот.

```mermaid
flowchart TB
  user(["<b>Користувач Telegram</b><br/>[Особа]"])
  dev(["<b>Розробник</b><br/>[Особа]"])

  telegramIn["<b>Telegram</b><br/>[Зовнішня система]<br/>Месенджер, надсилає оновлення"]

  subgraph system["Telegram-бот [Програмна система]"]
    server["<b>Бот-сервер</b><br/>[Контейнер: Node.js 24, TypeScript, Hono, grammY]<br/>Приймає оновлення, виконує команди,<br/>кешує курси й прогнози в пам'яті"]
    scripts["<b>Скрипти розробника</b><br/>[Контейнер: Node.js CLI]<br/>pnpm webhook:set, pnpm tunnel"]
  end

  telegramOut["<b>Telegram Bot API</b><br/>[Зовнішня система]"]
  rates["<b>ExchangeRate-API</b><br/>[Зовнішня система]"]
  meteo["<b>Open-Meteo</b><br/>[Зовнішня система]"]
  jokes["<b>JokeAPI</b><br/>[Зовнішня система]"]
  dogs["<b>Dog CEO</b><br/>[Зовнішня система]"]

  user -- "Пише команди,<br/>натискає кнопки" --> telegramIn
  telegramIn -- "POST /telegram/webhook<br/>[HTTPS, секрет у заголовку]" --> server
  dev -- "GET /health<br/>[HTTP]" --> server
  dev -- "Запускає" --> scripts
  server -- "sendMessage, sendPhoto, answerCallbackQuery;<br/>getUpdates у режимі polling<br/>[HTTPS/JSON]" --> telegramOut
  scripts -- "setWebhook, setMyCommands<br/>[HTTPS/JSON]" --> telegramOut
  server -- "Курси<br/>[HTTPS/JSON]" --> rates
  server -- "Прогноз<br/>[HTTPS/JSON]" --> meteo
  server -- "Жарти<br/>[HTTPS/JSON]" --> jokes
  server -- "Адреси фото<br/>[HTTPS/JSON]" --> dogs

  classDef person fill:#08427b,stroke:#052e56,color:#ffffff
  classDef container fill:#438dd5,stroke:#2e6295,color:#ffffff
  classDef external fill:#999999,stroke:#6b6b6b,color:#ffffff
  class user,dev person
  class server,scripts container
  class telegramIn,telegramOut,rates,meteo,jokes,dogs external
  style system fill:none,stroke:#1168bd,stroke-width:2px,stroke-dasharray:6 4
```

- Telegram тут показаний двічі: зверху — як месенджер, що надсилає боту оновлення, знизу — як Bot API, куди бот надсилає відповіді. Це та сама система, розділена тільки для того, щоб стрілки не перетиналися.
- Бази даних немає. Кеш курсів (1 година) і прогнозів (15 хвилин) живе в пам'яті процесу й очищається після перезапуску.
- Бот-сервер працює в одному з двох режимів (`BOT_MODE`): `webhook`, коли Telegram сам надсилає оновлення на `/telegram/webhook`, або `polling`, коли сервер сам питає Telegram про нові оновлення.
- Локально Telegram достукується до вебхука через тунель ngrok (`pnpm tunnel`). Це деталь розгортання, тому на діаграмах його немає.

## 3. Компоненти бот-сервера

Що всередині бот-сервера. Кожен модуль складається з шарів `presentation` → `application` → адаптери.

```mermaid
flowchart TB
  telegramIn["<b>Telegram</b><br/>[Зовнішня система]<br/>Надсилає оновлення"]
  dev(["<b>Розробник</b><br/>[Особа]"])

  subgraph server["Бот-сервер [Контейнер: Node.js, Hono, grammY]"]
    http["<b>HTTP-застосунок</b><br/>[Компонент: Hono, app.ts]<br/>Монтує маршрути модулів і вебхук"]
    webhook["<b>Вебхук Telegram</b><br/>[Компонент: shared/http]<br/>Перевіряє секрет,<br/>передає оновлення боту"]
    healthRoute["<b>Модуль health</b><br/>[Компонент]<br/>GET /health"]
    bot["<b>Бот</b><br/>[Компонент: grammY, bot.ts]<br/>Передає оновлення модулям по черзі"]

    subgraph currency["Модуль currency"]
      convertHandler["<b>Обробник /convert</b><br/>[presentation]"]
      currencyService["<b>CurrencyService</b><br/>[application]<br/>Розбір команди, конвертація"]
      erApi["<b>ErApiExchangeRates</b><br/>[adapter]<br/>Кеш 1 год"]
    end

    subgraph weather["Модуль weather"]
      weatherHandlers["<b>Обробники /weather<br/>і кнопок міст</b><br/>[presentation]"]
      weatherService["<b>WeatherService</b><br/>[application]<br/>Меню міст, текст прогнозу"]
      openMeteo["<b>OpenMeteoWeatherForecast</b><br/>[adapter]<br/>Кеш 15 хв"]
    end

    subgraph joke["Модуль joke"]
      jokeHandler["<b>Обробник /joke</b><br/>[presentation]"]
      jokeService["<b>JokeService</b><br/>[application]<br/>Категорія, текст жарту"]
      jokeApi["<b>JokeApiJokes</b><br/>[adapter]<br/>Без кешу"]
    end

    subgraph dog["Модуль dog"]
      dogHandler["<b>Обробник /dog</b><br/>[presentation]"]
      dogService["<b>DogService</b><br/>[application]<br/>Фото або текст помилки"]
      dogCeo["<b>DogCeoDogPhotos</b><br/>[adapter]<br/>Без кешу"]
    end

    subgraph greeting["Модуль greeting"]
      greetingHandlers["<b>Обробники /start<br/>і будь-якого тексту</b><br/>[presentation]"]
      greetingService["<b>GreetingService</b><br/>[application]<br/>Привітання, повтор тексту"]
    end

    messenger["<b>Messenger</b><br/>[Компонент: shared]<br/>Порт і TelegramMessenger:<br/>надсилає повідомлення,<br/>кнопки й фото"]
  end

  rates["<b>ExchangeRate-API</b><br/>[Зовнішня система]"]
  meteo["<b>Open-Meteo</b><br/>[Зовнішня система]"]
  jokes["<b>JokeAPI</b><br/>[Зовнішня система]"]
  dogs["<b>Dog CEO</b><br/>[Зовнішня система]"]
  telegramOut["<b>Telegram Bot API</b><br/>[Зовнішня система]<br/>Приймає відповіді бота"]

  telegramIn -- "POST /telegram/webhook" --> http
  dev -- "GET /health" --> http
  http --> webhook
  http --> healthRoute
  webhook --> bot

  bot -- "1: /convert" --> convertHandler
  bot -- "2: /weather, кнопки" --> weatherHandlers
  bot -- "3: /joke" --> jokeHandler
  bot -- "4: /dog" --> dogHandler
  bot -- "5: /start, інший текст" --> greetingHandlers

  convertHandler --> currencyService
  currencyService -- "порт ExchangeRates" --> erApi
  weatherHandlers --> weatherService
  weatherService -- "порт WeatherForecast" --> openMeteo
  jokeHandler --> jokeService
  jokeService -- "порт Jokes" --> jokeApi
  dogHandler --> dogService
  dogService -- "порт DogPhotos" --> dogCeo
  greetingHandlers --> greetingService

  currencyService -- "порт Messenger" --> messenger
  weatherService -- "порт Messenger" --> messenger
  jokeService -- "порт Messenger" --> messenger
  dogService -- "порт Messenger" --> messenger
  greetingService -- "порт Messenger" --> messenger

  erApi -- "HTTPS/JSON" --> rates
  openMeteo -- "HTTPS/JSON" --> meteo
  jokeApi -- "HTTPS/JSON" --> jokes
  dogCeo -- "HTTPS/JSON" --> dogs
  messenger -- "sendMessage, sendPhoto" --> telegramOut
  weatherHandlers -. "answerCallbackQuery" .-> telegramOut
  bot -. "getUpdates (режим polling)" .-> telegramOut

  classDef person fill:#08427b,stroke:#052e56,color:#ffffff
  classDef component fill:#85bbf0,stroke:#5d82a8,color:#000000
  classDef external fill:#999999,stroke:#6b6b6b,color:#ffffff
  class dev person
  class http,webhook,bot,messenger,convertHandler,currencyService,erApi,weatherHandlers,weatherService,openMeteo,jokeHandler,jokeService,jokeApi,dogHandler,dogService,dogCeo,greetingHandlers,greetingService,healthRoute component
  class telegramIn,telegramOut,rates,meteo,jokes,dogs external
  style server fill:none,stroke:#438dd5,stroke-width:2px,stroke-dasharray:6 4
  style currency fill:none,stroke:#5d82a8,stroke-dasharray:3 3
  style weather fill:none,stroke:#5d82a8,stroke-dasharray:3 3
  style joke fill:none,stroke:#5d82a8,stroke-dasharray:3 3
  style dog fill:none,stroke:#5d82a8,stroke-dasharray:3 3
  style greeting fill:none,stroke:#5d82a8,stroke-dasharray:3 3
```

- **Порядок модулів важливий.** Бот пропонує оновлення модулям у порядку з `registerModules`: currency → weather → joke → dog → greeting (номери на стрілках), і спрацьовує перший обробник, який підійшов. `greeting` відповідає на будь-який текст, тому стоїть останнім. Розташування блоків на схемі цього порядку не відображає: його вибирає Mermaid.
- **Сервіси не знають про Telegram і зовнішні API.** Вони працюють тільки з портами (`Messenger`, `ExchangeRates`, `WeatherForecast`, `Jokes`, `DogPhotos`), а адаптери реалізують ці порти через конкретні технології.
- **`answerCallbackQuery`** обробник кнопок викликає напряму: це підтвердження натискання в протоколі Telegram, а не відповідь користувачу.
- **Зв'язування на діаграмі не показане.** Усі компоненти створює й зв'язує `container.ts` за конфігом із `config.ts`, а запускає `index.ts`.

## Коли оновлювати

- Новий модуль: додати його на рівень 3 і стрілку від бота з номером, під яким він стоїть у `registerModules`.
- Нова зовнішня система: додати її на всі три рівні.
- Новий контейнер (наприклад, база даних): рівні 2 і 3.
