# Документація

## Уся система

- [architecture.md](architecture.md) — C4-діаграми: контекст системи, контейнери й компоненти бот-сервера.
- [deploy.md](deploy.md) — як розгорнути бота на сервері.

## Модулі

Поточна поведінка кожного модуля описана в use cases, конкретні зміни — у спеках. Структура папок описана в `CLAUDE.md`, розділ «Документація».

| Модуль | Use cases | Спеки |
|---|---|---|
| currency | [UC-CURRENCY-01: конвертація валют](currency/use-cases/UC-CURRENCY-01-convert.md) | — |
| weather | [UC-WEATHER-01: прогноз погоди в обласному центрі](weather/use-cases/UC-WEATHER-01-city-forecast.md) | — |
| joke | [UC-JOKE-01: випадковий жарт](joke/use-cases/UC-JOKE-01-random-joke.md) | — |
| dog | [UC-DOG-01: випадкове фото собаки](dog/use-cases/UC-DOG-01-random-photo.md) | [2026-12-10: команда /dog](dog/specs/2026-12-10-dog-command.md) |
| greeting | [UC-GREETING-01: привітання](greeting/use-cases/UC-GREETING-01-start.md), [UC-GREETING-02: повтор тексту](greeting/use-cases/UC-GREETING-02-echo.md) | — |

## ТЗ курсу

Вихідні вимоги курсу, без змін. Наші спеки посилаються на них і описують, як їх адаптовано під цього бота.

- [03-joke.md](course/03-joke.md) — команда `/joke`.
- [04-dog.md](course/04-dog.md) — команда `/dog`.
