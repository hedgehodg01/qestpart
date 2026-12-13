# Сайт квеста для GitHub Pages

Статический сайт с полем ввода слов, полем для электронной почты, отдельным файлом ответов (`responses.json`) и отправкой аудиофайла `quest.wav` при вводе секретного словосочетания.

## Файлы проекта

- `index.html` — страница сайта.
- `style.css` — оформление.
- `app.js` — логика проверки фраз и отправки запроса на отправку письма.
- `responses.json` — отдельный файл со всеми вариантами ответов и секретной фразой.
- `quest.wav` — ваш аудиофайл (положите его в корень репозитория рядом с `index.html`).

## Как настроить ответы

Откройте `responses.json`:
- `secretPhrase` — словосочетание, при вводе которого (вместе с почтой) отправляется `quest.wav`.
- `responses` — пары `"введённая фраза": "ответ на экране"`. Регистр букв и лишние пробелы не учитываются.
- `defaultResponse` — ответ, если введённой фразы нет в списке.

## Как работает отправка `quest.wav` на почту (бесплатно)

GitHub Pages отдаёт только статические файлы и не имеет встроенного почтового сервера. Чтобы письмо с вложением `quest.wav` реально приходило на почту, подключите бесплатный обработчик на **Google Apps Script**:

1. Откройте [script.google.com](https://script.google.com/) и создайте новый проект.
2. Вставьте следующий код:

```javascript
function doPost(e) {
  try {
    const data = JSON.parse(e.postData.contents);
    const email = data.email;
    const audioUrl = data.audioUrl;
    const fileName = data.fileName || 'quest.wav';

    if (!email || !audioUrl) {
      return jsonResponse({ ok: false, error: 'Не передан email или ссылка на файл' });
    }

    const fileResponse = UrlFetchApp.fetch(audioUrl);
    const audioBlob = fileResponse.getBlob().setName(fileName);

    GmailApp.sendEmail(
      email,
      'Ваш аудиофайл квеста',
      'Поздравляем! Вы ввели верное словосочетание. Файл quest.wav во вложении.',
      { attachments: [audioBlob] }
    );

    return jsonResponse({ ok: true });
  } catch (err) {
    return jsonResponse({ ok: false, error: err.message });
  }
}

function jsonResponse(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}
```

3. Нажмите **Начать развёртывание → Новое развёртывание → Веб-приложение**:
   - **Запуск от имени**: Меня.
   - **У кого есть доступ**: Все.
4. Скопируйте полученный URL веб-приложения и вставьте его в `app.js` вместо `YOUR_GOOGLE_APPS_SCRIPT_WEB_APP_URL`.

## Публикация на GitHub Pages

1. Загрузите `index.html`, `style.css`, `app.js`, `responses.json` и ваш файл `quest.wav` в репозиторий на GitHub.
2. В настройках репозитория откройте **Settings → Pages**, выберите ветку `main` и папку `/ (root)`.
3. После публикации сайт будет доступен по адресу `https://<ваш-логин>.github.io/<имя-репозитория>/`.
