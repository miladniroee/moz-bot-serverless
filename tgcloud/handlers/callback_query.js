import { api } from 'sdk';
import { syncUser } from '../lib/users.js';
import { playTicTacToe } from '../lib/tictactoe.js';

// handlers/callback_query — receives the Telegram `CallbackQuery` as `input`.
export default async function (query) {
  if (!query || typeof query !== 'object') return;
  if (!query.data || !query.message) return;

  await syncUser({ callback_query: query });

  const userId = String(query.from.id);
  const chatId = query.message.chat.id;
  const messageId = String(query.message.message_id);

  const [gameMethod, ownerId, action] = String(query.data).split('_');

  let text = '';
  let replyMarkup = [];
  let answerQuery = false;
  let editText = null;

  if (gameMethod !== 'g1') {
    text = 'الان نمی‌تونیم این بازی رو انجام بدیم عزیزم';
  } else if (userId !== ownerId) {
    text = 'این بازی واسه تو نیست قشنگم';
    answerQuery = true;
  } else {
    const game = await playTicTacToe(userId, messageId, action);
    text = game.text;
    replyMarkup = game.replyMarkup;
    answerQuery = game.answerQuery;
    editText = game.text;
  }

  if (answerQuery) {
    await api.answerCallbackQuery({
      callback_query_id: query.id,
      text,
      show_alert: true,
    });
    return;
  }

  const payload = {
    chat_id: chatId,
    message_id: query.message.message_id,
    text: editText ?? text,
  };

  if (replyMarkup && Object.keys(replyMarkup).length > 0) {
    payload.reply_markup = replyMarkup;
  }

  await api.editMessageText(payload);
}
