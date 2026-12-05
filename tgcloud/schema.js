import {
  table,
  integer,
  text,
  boolean,
  json,
  index,
  primaryKey,
  sql,
} from 'sdk/db';

// users — telegram users and chats the bot has seen.
export const users = table('users', {
  id: text('id').primaryKey(),
  name: text('name'),
  username: text('username'),
  displayName: text('display_name'),
  type: text('type').notNull(),
  isActive: boolean('is_active').notNull().default(true),
  createdAt: integer('created_at', { mode: 'timestamp' }).default(sql`(unixepoch())`),
});

// recommendation — texts suggested by users through /suggest.
export const recommendation = table('recommendation', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  text: text('text').notNull(),
  createdAt: integer('created_at', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
});

// game_state — one row per tic-tac-toe game (keyed by user + message).
// No foreign keys: the tgcloud runtime runs with FKs off, so integrity is kept
// in application code (game rows are always written after the user is synced).
export const gameState = table(
  'game_state',
  {
    userId: text('user_id').notNull(),
    messageId: text('message_id').notNull(),
    userMark: text('user_mark').notNull(),
    botMark: text('bot_mark').notNull(),
    game: json('game').notNull(),
    winner: text('winner'),
    createdAt: integer('created_at', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
  },
  (t) => ({
    pk: primaryKey({ columns: [t.userId, t.messageId] }),
    userIdx: index('idx_game_state_user').on(t.userId),
  }),
);
