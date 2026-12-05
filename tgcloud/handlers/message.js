import { api } from 'sdk';
import { syncUser } from '../lib/users.js';
import { handleMessageText } from '../lib/responder.js';

// handlers/message — receives the Telegram `Message` as `input`.
export default async function (message) {
  if (!message || typeof message !== 'object') return;

  // Ignore forwarded messages, same intent as the PHP version.
  if (message.forward_origin || message.forward_from_chat) return;

  await syncUser({ message });

  const text = message.text ?? '';
  const fromId = message.from?.id;
  const chatId = message.chat?.id;
  if (fromId === undefined || chatId === undefined) return;

  const response = await handleMessageText(String(text), String(fromId), String(chatId));
  if (!response) return;

  const payload = {
    chat_id: chatId,
    text: response.text,
    reply_to_message_id: message.message_id,
  };

  if (response.replyMarkup && Object.keys(response.replyMarkup).length > 0) {
    payload.reply_markup = response.replyMarkup;
  }

  await api.sendMessage(payload);
}
