# Система рекомендації товарів

Веб-застосунок для персоналізованих рекомендацій на основі оцінок користувачів. Алгоритм — User-Based Collaborative Filtering з косинусною подібністю.

## Що вміє

- додавати користувачів, товари та оцінки (1–5 зірок)
- рекомендувати товари конкретному користувачу через KNN
- будувати графіки: матриця схожості, схожість пар, Precision@K
- генерувати текстовий звіт і завантажувати його

## Стек

- React 19 + Chart.js (фронтенд)
- Node.js + Express 5 (бекенд)
- Jest (unit-тести)
- winston (логи)
- JSON файли (зберігання даних)

## Запуск

```bash
cd server && npm install && npm start
```

```bash
cd client && npm install && npm start
```

Відкрити: http://localhost:3000

Налаштування (порт, K, TopN тощо) — `server/config.json`.
Логи — `server/logs/app.log`.

## Тести

```bash
# Unit-тести алгоритму CF (Jest, 13 тестів):
cd server && npm test

# Компонентні тести React:
cd client && npm test
```

## Виправлені дефекти (task2)

| Bug ID | Опис | Файл |
|--------|------|------|
| BUG-001 | Хибний boilerplate-тест завжди завершувався невдачею | `client/src/App.test.js` |
| BUG-002 | Захардкоджений `http://localhost:5001/api` унеможливлював деплой | `client/src/api.js` |
| BUG-003 | Сервер падав із ENOENT якщо файли даних були відсутні | `server/index.js` |
| BUG-004 | Параметри `k=0` та `topN=-1` приймалися без валідації | `server/routes/recommend.js` |
