# Plan View

Мобільний тиждень тренувань з [intervals.icu](https://intervals.icu): список днів Пн–Нд, план і факт, деталі тренування з графіком потужності.

- Статичний PWA (Vite + Preact), без сервера. Запити йдуть напряму в API intervals.icu.
- Особистий API key зберігається тільки в `localStorage` телефону, у репозиторії його немає.
- Лише читання: застосунок нічого не змінює в intervals.icu.

## Запуск

```sh
npm install
npm run dev        # http://localhost:5173/plan-view/
npm run dev -- --open '/plan-view/?demo'   # демо-дані без ключа
```

`?demo` у будь-якій адресі вмикає демо-дані.

## Деплой

Push у `main` збирає сайт і публікує його на GitHub Pages (`.github/workflows/deploy.yml`).
Потрібно один раз увімкнути: Settings → Pages → Source: **GitHub Actions**.

## На iPhone

Відкрий сайт у Safari → Поділитися → «На екран Додому». Далі застосунок відкривається на весь екран.
