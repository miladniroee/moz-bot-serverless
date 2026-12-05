import {
  db,
} from 'sdk';
import { eq } from 'sdk/db';
import { users } from '../schema.js';

// Mirrors App\Application::syncUser(): keeps the users table in step with the
// chats/users seen in an update. Works for both message and callback_query.
export async function syncUser(update) {
  if (!update || typeof update !== 'object') return;

  let chat;
  let from;

  if (update.message) {
    chat = update.message.chat;
    from = update.message.from;
  } else if (update.callback_query && update.callback_query.message) {
    chat = update.callback_query.message.chat;
    from = update.callback_query.from;
  } else {
    return;
  }

  const pick = (object) => {
    if (!object) return null;

    let name = null;
    if (object.first_name !== undefined) {
      name = object.first_name + (object.last_name !== undefined ? ' ' + object.last_name : '');
    } else if (object.title !== undefined) {
      name = object.title;
    }

    return {
      id: String(object.id),
      name: name === null ? null : name.trim(),
      username: object.username !== undefined ? object.username : null,
      type: object.type !== undefined ? object.type : 'private',
    };
  };

  const entries = [pick(chat), pick(from)].filter(Boolean);

  // Later entries win, matching the PHP keyed-by-id behaviour.
  const byId = new Map();
  for (const entry of entries) byId.set(entry.id, entry);

  for (const user of byId.values()) {
    const existing = await db.select().from(users).where(eq(users.id, user.id)).get();

    if (existing) {
      await db
        .update(users)
        .set({ name: user.name, username: user.username })
        .where(eq(users.id, user.id))
        .run();
    } else {
      await db
        .insert(users)
        .values({
          id: user.id,
          name: user.name,
          username: user.username,
          type: user.type,
        })
        .onConflictDoNothing({ target: users.id })
        .run();
    }
  }
}
