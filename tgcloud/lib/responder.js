import { db } from 'sdk';
import { eq } from 'sdk/db';
import { users, recommendation } from '../schema.js';
import randomTexts from './texts/random.js';
import motivateTexts from './texts/motivate.js';
import idiomTexts from './texts/idiom.js';
import { make as personalizeText } from './personalize.js';

// Ported from App/Response/CommandHandler.php.

const ALLOWED_COMMANDS = {
  motivate: '/mozivate',
  idiomMatch: '/idiom',
  suggest: '/suggest',
  game: '/game',
};

function pick(list) {
  return list[Math.floor(Math.random() * list.length)];
}

export function handleCommand(message, userId) {
  // Returns { text, replyMarkup } or null when the text is not a command.
  for (const [method, command] of Object.entries(ALLOWED_COMMANDS)) {
    if (!message.includes(command)) continue;

    if (method === 'motivate') {
      return { text: pick(motivateTexts) + '\n\n 🍌', replyMarkup: [] };
    }

    if (method === 'idiomMatch') {
      return { text: pick(idiomTexts) + '\n🍌🍌', replyMarkup: [] };
    }

    if (method === 'suggest') {
      return { text: '', replyMarkup: [], suggest: true, command };
    }

    if (method === 'game') {
      return {
        text: 'چی دوست داری بازی کنیم؟',
        replyMarkup: {
          inline_keyboard: [
            [{ text: 'Tic Tac Toe', callback_data: `g1_${userId}_start` }],
          ],
        },
      };
    }
  }

  return null;
}

export async function handleSuggest(message, command) {
  const text = message.replace(command, '').trim();

  if (!text) {
    return 'باید در ادامه‌ی کامند یه چیزی بنویسی که من اضافه‌ش کنم.';
  }

  if (text.split(' ').length < 3) {
    return 'حداقل باید سه تا کلمه باشه.';
  }

  await db.insert(recommendation).values({ text }).run();

  return 'اضافه شد.\n بررسی می‌کنم اگر خیلی ناجور نبود اضافه میشه به لیست.';
}

const IGNORE_WORDS = ['اموزش', 'آموزش', 'موزاییک', 'موزیک', 'موزه', 'موزدور'];

const MOOZ_PATTERN = /م+و+ز/u;

export async function handleMessageText(message, userId, chatId) {
  let text = '';
  let replyMarkup = [];

  if (message.includes('/')) {
    const command = handleCommand(message, userId);
    if (command && command.suggest) {
      text = await handleSuggest(message, command.command);
    } else if (command) {
      text = command.text;
      replyMarkup = command.replyMarkup;
    }
  }

  const foundIgnoreWord = IGNORE_WORDS.some((word) => message.includes(word));

  if (!text && !foundIgnoreWord && (message.includes('موز') || MOOZ_PATTERN.test(message))) {
    const user = await db
      .select({ id: users.id, displayName: users.displayName })
      .from(users)
      .where(eq(users.id, userId))
      .get();

    const displayName = user ? user.displayName : null;

    let random;
    do {
      random = pick(randomTexts);
    } while (random.includes(':name') && displayName === null);

    if (displayName) random = random.replaceAll(':name', displayName);

    random = personalizeText(userId, chatId, random);

    text = random;
  }

  if (!text) return null;

  return { text, replyMarkup };
}
