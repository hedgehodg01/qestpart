// URL вашего развёрнутого Google Apps Script (см. README.md)
const EMAIL_ENDPOINT = 'https://script.google.com/macros/s/AKfycby3FPCDf15rQrt6ulIxn17lVHFuV6ijjGT2QJKmoeLnrLcEMgTnZQZx0XWEn-KZKGFG/exec';

// Путь к аудиофайлу на вашем сайте GitHub Pages
const QUEST_AUDIO_FILENAME = 'quest.wav';

const form = document.getElementById('quest-form');
const wordsInput = document.getElementById('words-input');
const emailInput = document.getElementById('email-input');
const submitBtn = document.getElementById('submit-btn');
const responseBox = document.getElementById('response-box');
const responseText = document.getElementById('response-text');
const emailStatus = document.getElementById('email-status');

let responsesConfig = null;

async function loadResponses() {
  if (responsesConfig) return responsesConfig;

  const res = await fetch('./responses.json', { cache: 'no-store' });
  if (!res.ok) {
    throw new Error('Не удалось загрузить файл responses.json');
  }
  responsesConfig = await res.json();
  return responsesConfig;
}

function normalizePhrase(text) {
  return text.trim().toLowerCase().replace(/\s+/g, ' ');
}

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function showResponse(text, statusMessage = '', statusType = 'info') {
  responseText.textContent = text;
  responseBox.classList.remove('hidden');

  if (statusMessage) {
    emailStatus.textContent = statusMessage;
    emailStatus.className = `email-status ${statusType}`;
  } else {
    emailStatus.textContent = '';
    emailStatus.className = 'email-status hidden';
  }
}

async function sendQuestAudio(email, phrase) {
  if (!EMAIL_ENDPOINT || EMAIL_ENDPOINT === 'YOUR_GOOGLE_APPS_SCRIPT_WEB_APP_URL') {
    throw new Error('Почтовый обработчик ещё не настроен (укажите EMAIL_ENDPOINT в app.js).');
  }

  const audioUrl = new URL(QUEST_AUDIO_FILENAME, window.location.href).href;

  const response = await fetch(EMAIL_ENDPOINT, {
    method: 'POST',
    headers: {
      'Content-Type': 'text/plain;charset=utf-8'
    },
    body: JSON.stringify({
      email,
      phrase,
      audioUrl,
      fileName: QUEST_AUDIO_FILENAME
    })
  });

  if (!response.ok) {
    throw new Error(`Ошибка сервера (${response.status})`);
  }

  const data = await response.json();
  if (!data.ok) {
    throw new Error(data.error || 'Не удалось отправить письмо');
  }
}

form.addEventListener('submit', async (event) => {
  event.preventDefault();

  const rawWords = wordsInput.value;
  const normalizedWords = normalizePhrase(rawWords);
  const email = emailInput.value.trim();

  if (!normalizedWords) {
    showResponse('Пожалуйста, введите слово или словосочетание.');
    wordsInput.focus();
    return;
  }

  if (email && !isValidEmail(email)) {
    showResponse('Проверьте корректность адреса электронной почты.');
    emailInput.focus();
    return;
  }

  submitBtn.disabled = true;

  try {
    const config = await loadResponses();
    const secretPhrase = normalizePhrase(config.secretPhrase || '');
    const responsesMap = Object.fromEntries(
      Object.entries(config.responses || {}).map(([key, value]) => [
        normalizePhrase(key),
        value
      ])
    );

    if (normalizedWords === secretPhrase) {
      if (!email) {
        showResponse(
          config.secretNeedEmailResponse || 'Укажите почту, чтобы получить файл quest.wav.',
          'Поле почты не заполнено.',
          'info'
        );
        emailInput.focus();
        return;
      }

      showResponse(config.secretResponse, 'Отправляем quest.wav на вашу почту...', 'info');
      await sendQuestAudio(email, normalizedWords);
      showResponse(
        config.secretResponse,
        `Файл ${QUEST_AUDIO_FILENAME} успешно отправлен на ${email}.`,
        'success'
      );
      return;
    }

    const reply = responsesMap[normalizedWords] || config.defaultResponse || 'Ответа не найдено.';
    showResponse(reply);
  } catch (error) {
    showResponse(
      responsesConfig?.secretResponse || 'Произошла ошибка при обработке запроса.',
      error.message,
      'error'
    );
  } finally {
    submitBtn.disabled = false;
  }
});
