# Деплой на сервер

Інструкція, як вручну розгорнути бота на сервері: від стандартної сторінки Nginx до бота, який відповідає через вебхук по HTTPS. Коли все це запрацює вручну, наступним кроком буде CI/CD (див. [кінець документа](#що-далі-cicd)).

## Що вийде в кінці

```
Telegram ──HTTPS──▶ Nginx :443 ──HTTP──▶ Node (Hono) 127.0.0.1:3000
                    (сертифікат                 (systemd тримає процес
                     Let's Encrypt)              запущеним)
```

- **Node-застосунок** слухає порт `3000`. Ззовні цей порт закритий фаєрволом.
- **systemd** запускає застосунок, перезапускає його після падіння й після ребуту сервера.
- **Nginx** приймає запити на твій домен на портах 80/443 і передає їх застосунку (reverse proxy).
- **certbot** видає безкоштовний HTTPS-сертифікат і сам його продовжує.
- **Telegram** надсилає оновлення на `https://<домен>/telegram/webhook`. Вебхуки Telegram працюють тільки по HTTPS, тому без сертифіката бот на сервері не отримає жодного повідомлення.

## Позначення

Інструкція розрахована на Ubuntu / Debian. Далі в командах заміни:

| Що в інструкції | На що замінити |
|---|---|
| `bot.example.com` | твій домен |
| `/opt/telegram-bot` | можна залишити як є: тут лежатиме код |
| `<user>` | користувач, під яким заходиш на сервер (покаже команда `whoami`) |

Всі команди виконуються на сервері через SSH, якщо не сказано інше.

---

## 1. Перевірити домен

DNS-запис домену має вказувати на IP сервера. Без цього certbot не видасть сертифікат.

```bash
dig +short bot.example.com
```

Має вивести IP твого сервера. Якщо `dig` немає: `sudo apt install -y dnsutils`.

Якщо у браузері за адресою `http://bot.example.com` відкривається сторінка «Welcome to nginx!», домен уже налаштований правильно.

## 2. Не працювати під root

Якщо заходиш на сервер як `root`, створи звичайного користувача з правами `sudo` і далі працюй під ним:

```bash
adduser <user>
usermod -aG sudo <user>
```

Потім перезайди: `ssh <user>@bot.example.com`.

Застосунок запускатиметься від цього користувача, а не від root: якщо в коді знайдеться вразливість, вона не дасть доступу до всього сервера.

## 3. Фаєрвол

Відкриваємо тільки SSH і веб-порти. Порт `3000` лишається закритим ззовні, до застосунку можна достукатися тільки через Nginx.

```bash
sudo ufw allow OpenSSH
sudo ufw allow 'Nginx Full'
sudo ufw enable
sudo ufw status
```

> Спершу `allow OpenSSH`, потім `enable`. Якщо зробити навпаки, фаєрвол закриє твоє SSH-з'єднання і на сервер не зайти.

`Nginx Full` відкриває порти 80 і 443.

## 4. Встановити Node.js 24, pnpm і git

Проєкт використовує Node 24 (`@types/node` 24, `--env-file`). Ставимо його з репозиторію NodeSource:

```bash
curl -fsSL https://deb.nodesource.com/setup_24.x | sudo -E bash -
sudo apt install -y nodejs git
sudo npm install -g pnpm
```

Перевірка:

```bash
node -v    # v24.x.x
pnpm -v
which node # /usr/bin/node, цей шлях знадобиться для systemd
```

## 5. Склонувати репозиторій

```bash
sudo mkdir -p /opt/telegram-bot
sudo chown $USER:$USER /opt/telegram-bot
git clone https://github.com/hhgtl/ai-fullstack-engineer-course.git /opt/telegram-bot
cd /opt/telegram-bot
```

Якщо репозиторій приватний, `git clone` по HTTPS попросить логін. Тоді треба додати на сервері SSH-ключ як deploy key у налаштуваннях репозиторію на GitHub і клонувати через `git@github.com:...`.

## 6. Зібрати проєкт

```bash
cd /opt/telegram-bot
pnpm install --frozen-lockfile
pnpm build
```

- `--frozen-lockfile` ставить рівно ті версії, що в `pnpm-lock.yaml`, і падає, якщо lock-файл не збігається з `package.json`. На сервері версії не мають «тихо» оновлюватися.
- `pnpm build` компілює TypeScript з `src/` у `dist/`. Запускається саме `dist/index.js`.

## 7. Створити `.env`

`.env` не лежить у git, тому на сервері його треба створити вручну.

Спершу згенеруй секрет для вебхука:

```bash
openssl rand -hex 32
```

Потім створи файл:

```bash
cp .env.example .env
nano .env
```

Заповни так:

```env
TELEGRAM_BOT_TOKEN=<токен бойового бота від @BotFather>
BOT_MODE=webhook
TELEGRAM_WEBHOOK_SECRET=<рядок з openssl rand -hex 32>
PORT=3000
```

`NGROK_DOMAIN` на сервері не потрібен, його можна видалити.

> На сервері використовуй токен **бойового** бота, а локально, в режимі `polling`, — окремого тестового. Polling видаляє вебхук, тож якщо запустити його локально з тим самим токеном, бот на сервері перестане отримувати повідомлення.

Закрий файл від інших користувачів сервера, бо в ньому токен:

```bash
chmod 600 .env
```

## 8. Пробний запуск вручну

Перед тим як віддавати застосунок systemd, переконайся, що він взагалі стартує:

```bash
pnpm start
```

Очікуваний вивід:

```
Server listening on port 3000 (bot mode: webhook)
```

Якщо замість цього бачиш `Invalid environment variables`, у `.env` чогось не вистачає: текст помилки підкаже, чого саме.

У **другому** SSH-вікні перевір, що сервер відповідає:

```bash
curl http://127.0.0.1:3000/health
# {"status":"ok"}
```

Повернись у перше вікно й зупини застосунок: `Ctrl+C`.

## 9. systemd: щоб застосунок працював постійно

Поки застосунок запущений з терміналу, він зупиниться, щойно закриєш SSH. systemd запускатиме його у фоні, перезапустить після падіння і після ребуту сервера.

Створи файл сервісу:

```bash
sudo nano /etc/systemd/system/telegram-bot.service
```

Вміст (заміни `<user>`):

```ini
[Unit]
Description=Telegram bot (Hono + grammY)
After=network-online.target
Wants=network-online.target

[Service]
Type=simple
User=<user>
WorkingDirectory=/opt/telegram-bot
ExecStart=/usr/bin/node --env-file=.env dist/index.js
Environment=NODE_ENV=production
Restart=always
RestartSec=5

[Install]
WantedBy=multi-user.target
```

Що тут важливо:

- `WorkingDirectory` — з цієї папки читаються `.env` і `dist/`.
- `ExecStart` — та сама команда, що `pnpm start`, тільки без pnpm посередині. Так сигнал зупинки (`SIGTERM`) іде прямо в Node, і бот коректно завершується (`shutdown()` в `src/index.ts`).
- `Restart=always` + `RestartSec=5` — якщо процес упав, через 5 секунд systemd підніме його знову.
- `WantedBy=multi-user.target` — разом з `enable` це означає «запускати при старті сервера».

Запусти сервіс:

```bash
sudo systemctl daemon-reload
sudo systemctl enable --now telegram-bot
sudo systemctl status telegram-bot
```

У статусі має бути `active (running)`. Перевір ще раз:

```bash
curl http://127.0.0.1:3000/health
```

Корисні команди:

```bash
sudo journalctl -u telegram-bot -f       # логи в реальному часі (вийти: Ctrl+C)
sudo journalctl -u telegram-bot -n 100   # останні 100 рядків логів
sudo systemctl restart telegram-bot      # перезапуск (після оновлення коду чи .env)
sudo systemctl stop telegram-bot         # зупинити
```

## 10. Nginx: reverse proxy замість заглушки

Стандартна сторінка «Welcome to nginx!» — це сайт `default`. Замінимо його своїм конфігом, який передає всі запити застосунку.

```bash
sudo nano /etc/nginx/sites-available/telegram-bot
```

Вміст (заміни домен):

```nginx
server {
    listen 80;
    listen [::]:80;
    server_name bot.example.com;

    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;

        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

- `server_name` — на який домен відповідає цей блок.
- `proxy_pass` — куди передавати запит: на застосунок на тому ж сервері.
- `proxy_set_header` — передають застосунку справжній домен, IP клієнта й протокол. Без них застосунок бачив би, що всі запити йдуть з `127.0.0.1` по HTTP.

Увімкни свій сайт і вимкни заглушку:

```bash
sudo ln -s /etc/nginx/sites-available/telegram-bot /etc/nginx/sites-enabled/
sudo rm /etc/nginx/sites-enabled/default
sudo nginx -t
sudo systemctl reload nginx
```

- `sites-available` — усі конфіги, `sites-enabled` — посилання на ті, що ввімкнені. `rm` видаляє лише посилання на `default`, сам файл лишається в `sites-available`.
- `nginx -t` перевіряє синтаксис. Якщо там помилка, **не роби** `reload`, спершу виправ конфіг.

Перевір з **локального комп'ютера**:

```bash
curl http://bot.example.com/health
# {"status":"ok"}
```

Заглушки більше немає, на запит відповідає твій застосунок.

## 11. HTTPS через certbot

```bash
sudo apt install -y certbot python3-certbot-nginx
sudo certbot --nginx -d bot.example.com
```

certbot спитає email (для попереджень про закінчення сертифіката) і згоду з умовами Let's Encrypt. Потім він:

1. перевірить, що домен справді вказує на цей сервер;
2. отримає сертифікат;
3. сам допише у твій конфіг Nginx блок `listen 443 ssl` і редірект з HTTP на HTTPS.

Перевір з локального комп'ютера:

```bash
curl https://bot.example.com/health
# {"status":"ok"}
```

Сертифікат діє 90 днів, certbot продовжує його автоматично. Перевір, що автопродовження спрацює:

```bash
sudo certbot renew --dry-run
```

## 12. Зареєструвати вебхук у Telegram

Тепер Telegram має дізнатися, куди надсилати повідомлення:

```bash
cd /opt/telegram-bot
pnpm webhook:set https://bot.example.com
```

Очікуваний вивід:

```
Webhook set: https://bot.example.com/telegram/webhook
Commands set: /start, /convert, /weather, /joke
Pending updates: 0
```

Скрипт бере токен і секрет з `.env`. Telegram надсилатиме цей секрет у заголовку кожного запиту, а застосунок відхилятиме запити без нього, тож викликати вебхук зможе тільки Telegram.

Напиши боту `/start` — він має відповісти. Паралельно можна дивитися логи: `sudo journalctl -u telegram-bot -f`.

Вебхук реєструється **один раз**. Повторно запускати `webhook:set` треба тільки якщо змінився домен, токен або `TELEGRAM_WEBHOOK_SECRET`.

## 13. Як оновити бота вручну

Після пушу нових змін на GitHub:

```bash
cd /opt/telegram-bot
git pull
pnpm install --frozen-lockfile
pnpm build
sudo systemctl restart telegram-bot
```

Саме ці команди потім виконуватиме CI/CD.

---

## Якщо щось не працює

| Симптом | Найімовірніша причина | Що зробити |
|---|---|---|
| У браузері досі «Welcome to nginx!» | Не видалено `sites-enabled/default` або не зроблено `reload` | Крок 10, перевір `ls /etc/nginx/sites-enabled/` |
| `502 Bad Gateway` | Nginx працює, а застосунок ні | `sudo systemctl status telegram-bot`, `sudo journalctl -u telegram-bot -n 50` |
| У логах `Invalid environment variables` | У `.env` бракує змінної або значення неправильне | Виправ `.env`, потім `sudo systemctl restart telegram-bot` |
| `certbot` падає з помилкою challenge | DNS не вказує на сервер або порт 80 закритий | Крок 1 (`dig`) і крок 3 (`ufw status`) |
| Бот мовчить, у виводі `webhook:set` є `Last delivery error` | Telegram не може достукатися або отримує помилку | Текст помилки підкаже: `401` — секрет у `.env` не збігається з зареєстрованим (запусти `webhook:set` ще раз), `502` — застосунок не запущений, SSL-помилка — проблема з сертифікатом |
| Бот перестав відповідати після локальної розробки | Локально запущено polling з бойовим токеном, він видалив вебхук | Використовуй локально тестового бота, на сервері знову `pnpm webhook:set https://bot.example.com` |

Корисна перевірка стану вебхука з будь-якого комп'ютера (підстав токен):

```bash
curl https://api.telegram.org/bot<TOKEN>/getWebhookInfo
```

## Що далі: CI/CD

Коли бот працює і оновлення з кроку 13 проходить без помилок, їх можна автоматизувати через GitHub Actions:

1. На кожен пуш у `main` workflow ставить залежності й запускає `pnpm typecheck` і `pnpm build`, щоб зламаний код не потрапив на сервер.
2. Якщо перевірки пройшли, workflow заходить на сервер по SSH і виконує команди з кроку 13.

Для цього знадобиться окремий SSH-ключ для GitHub Actions (у секретах репозиторію) і дозвіл користувачу `<user>` виконувати `systemctl restart telegram-bot` без пароля.
