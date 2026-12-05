import { db } from 'sdk';
import { eq, and, sql } from 'sdk/db';
import { gameState } from '../schema.js';
import { MinimaxTicTacToe } from './minimax-tictactoe.js';

// Ported from App/Games/TicTacToe.php.

const CHECKMARKS = ['🍓', '🥭', '🍌', '🍆', '🥒'];

const WIN_PATTERNS = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8],
  [0, 3, 6], [1, 4, 7], [2, 5, 8],
  [0, 4, 8], [2, 4, 6],
];

function emptyBoard() {
  return Array(9).fill('');
}

function emojiKeyboard(userId) {
  return {
    inline_keyboard: [
      CHECKMARKS.map((emoji) => ({
        text: emoji,
        callback_data: `g1_${userId}_st${emoji}`,
      })),
    ],
  };
}

function gameKeyboard(game, userId) {
  const cell = (index) => ({
    text: game[index] ? game[index] : ' ',
    callback_data: `g1_${userId}_${index}`,
  });

  return {
    inline_keyboard: [
      [cell(0), cell(1), cell(2)],
      [cell(3), cell(4), cell(5)],
      [cell(6), cell(7), cell(8)],
    ],
  };
}

function hasWinnerInBoard(game, botMark) {
  for (const [a, b, c] of WIN_PATTERNS) {
    if (game[a] !== '' && game[a] === game[b] && game[b] === game[c]) {
      return game[a] === botMark ? 'bot' : 'user';
    }
  }
  return null;
}

function isDraw(game) {
  return game.every((cell) => String(cell).trim() !== '');
}

async function getGameState(userId, messageId) {
  return db
    .select()
    .from(gameState)
    .where(and(eq(gameState.userId, userId), eq(gameState.messageId, messageId)))
    .get();
}

async function updateGameOnDB(userId, messageId, game, winner = null) {
  await db
    .update(gameState)
    .set({ game, winner })
    .where(and(eq(gameState.userId, userId), eq(gameState.messageId, messageId)))
    .run();
}

async function getStats(userId) {
  const rows = await db
    .select({ winner: gameState.winner, cnt: sql`count(*)` })
    .from(gameState)
    .where(eq(gameState.userId, userId))
    .groupBy(gameState.winner)
    .all();

  let user = 0;
  let bot = 0;
  let draw = 0;

  for (const row of rows) {
    if (row.winner === 'user') user = row.cnt;
    if (row.winner === 'bot') bot = row.cnt;
    if (row.winner === 'draw') draw = row.cnt;
  }

  return [user, bot, draw];
}

function chooseBotMark(userMark) {
  let botMark = CHECKMARKS[2];
  while (botMark === userMark) {
    botMark = CHECKMARKS[Math.floor(Math.random() * CHECKMARKS.length)];
  }
  return botMark;
}

// Returns { text, replyMarkup, answerQuery }
export async function playTicTacToe(userId, messageId, action) {
  let game = emptyBoard();
  let botMark = null;
  let userMark = null;

  const result = (text, replyMarkup = [], answerQuery = false) => ({
    text,
    replyMarkup,
    answerQuery,
  });

  // Just started — ask which fruit the user wants to be.
  if (action === 'start') {
    return result(
      'بیا با هم بازی کنیم،\nبرای شروع، انتخاب کن که می‌خوای کدوم یکی از میوه‌ها باشی...',
      emojiKeyboard(userId),
    );
  }

  // Choosing mark.
  if (action.startsWith('st')) {
    userMark = action.slice(2);
    botMark = chooseBotMark(userMark);

    await db
      .insert(gameState)
      .values({
        userId,
        messageId,
        botMark,
        userMark,
        game,
      })
      .run();

    // Random starting player.
    if (Math.floor(Math.random() * 2) === 1) {
      return result('این بار اول تو شروع کن', gameKeyboard(game, userId));
    }

    const ai = new MinimaxTicTacToe(game, botMark, userMark);
    game[ai.bestMove()] = botMark;
    await updateGameOnDB(userId, messageId, game);

    return result('اولین حرکت رو من رفتم، حالا نوبت توئه', gameKeyboard(game, userId));
  }

  const state = await getGameState(userId, messageId);

  if (!state) {
    return result('هنوز بازی رو نتونستم بسازم، دوباره انتخاب کن.', emojiKeyboard(userId));
  }

  game = state.game;
  botMark = state.botMark;
  userMark = state.userMark;

  // VALIDATIONS
  if (state.winner) {
    const texts = {
      user: 'این بازی رو تو بردی قبلا.',
      bot: 'این بازی رو من بردم.',
      draw: 'این بازی مساوی شده.',
    };
    return result(texts[state.winner] ?? '', [], true);
  }

  const index = Number(action);
  if (!Number.isInteger(index) || index < 0 || index > 8) {
    return result('این انتخاب معتبر نیست.', gameKeyboard(game, userId));
  }

  if (game[index] !== '') {
    return result('این خونه قبلاً انتخاب شده.', gameKeyboard(game, userId));
  }

  // User move.
  game[index] = userMark;

  const checkWinner = async () => {
    let winner = hasWinnerInBoard(game, botMark);
    if (!winner && isDraw(game)) winner = 'draw';

    if (!winner) return null;

    await updateGameOnDB(userId, messageId, game, winner);

    let text = {
      user: 'شما برنده‌ی یک موز طلایی شدی',
      bot: 'من بردم\nبیا قبول کن، مال این حرفا نیستی...',
      draw: 'این بازی رو مساوی شدیم،\nبرام /game رو بفرست تا دوباره بازی کنیم.',
    }[winner];

    const [userWins, botWins, draws] = await getStats(userId);
    text +=
      '\n\n' +
      '📊 آمار بازی' +
      '\n' +
      'برد شما: ' + userWins +
      '\n' +
      'برد موز: ' + botWins +
      '\n' +
      'مساوی: ' + draws;

    return result(text, gameKeyboard(game, userId));
  };

  const userWon = await checkWinner();
  if (userWon) return userWon;

  const ai = new MinimaxTicTacToe(game, botMark, userMark);
  game[ai.bestMove()] = botMark;

  const gameOver = await checkWinner();
  if (gameOver) return gameOver;

  await updateGameOnDB(userId, messageId, game);

  return result('من بازی کردم، حالا نوبت توئه.', gameKeyboard(game, userId));
}
