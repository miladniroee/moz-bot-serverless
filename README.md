# Moz Bot 🍌 (serverless)

A port of the PHP [moz-bot](https://github.com/miladniroee/moz-bot) to Telegram's serverless platform
(`tgcloud`). Whenever someone says **موز** in a chat, the bot replies with a
random banana sentence. It also has `/mozivate`, `/idiom`, `/suggest`, and a
minimax tic-tac-toe `/game`.

## Layout

| Path | What it is |
|------|------------|
| `tgcloud/schema.js` | Database tables (`users`, `recommendation`, `game_state`). |
| `tgcloud/handlers/message.js` | Handles `موز`, commands, and user sync. |
| `tgcloud/handlers/callback_query.js` | Handles tic-tac-toe inline buttons. |
| `tgcloud/lib/responder.js` | Message → reply logic (commands, ignore words, random texts). |
| `tgcloud/lib/tictactoe.js` | Tic-tac-toe game, ported from PHP. |
| `tgcloud/lib/minimax-tictactoe.js` | Minimax AI. |
| `tgcloud/lib/users.js` | Upserts Telegram users/chats seen in updates. |
| `tgcloud/lib/texts/` | `random`, `motivate`, `idiom` sentence lists. |
| `tgcloud/lib/personalize.js` | Per-user text hook (edit to customize). |

## Usage

```
npx tgcloud status     # see local vs cloud
npx tgcloud push       # deploy handlers + lib + schema
npx tgcloud migrate    # create tables in the database
npx tgcloud login      # link the bot token (interactive)
npx tgcloud webhook    # verify the webhook matches deployed handlers
```

The bot token is managed by `tgcloud login` — there is no `.env` file.

## Supported updates

- `message`: replies to messages containing `موز` (ignoring `موزیک`, `موزه`,
  `آموزش`, `موزاییک`, `موزدور`), and to the commands below.
- `callback_query`: drives tic-tac-toe.

| Command | Effect |
|---------|--------|
| `/mozivate` | Random motivational banana line. |
| `/idiom` | Random banana proverb. |
| `/suggest <text>` | Suggests a new banana line (needs ≥ 3 words). |
| `/game` | Starts tic-tac-toe. |

## Notes vs the PHP version

- The PHP CLI (`moz init`, `moz migrate`, `moz personalize`) is replaced by
  `tgcloud` commands and `tgcloud/schema.js`.
- `PersonalizeText::make()` is now `tgcloud/lib/personalize.js` (`make`).
- `game_state` has no foreign key — the serverless runtime runs with foreign
  keys off, so integrity is kept in application code.
- Forwarded messages are ignored (the original intent).
