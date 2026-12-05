// Minimax player for tic-tac-toe. Ported from App/Utils/MinimaxTicTacToe.php.

const PATTERNS = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8],
  [0, 3, 6], [1, 4, 7], [2, 5, 8],
  [0, 4, 8], [2, 4, 6],
];

export class MinimaxTicTacToe {
  constructor(board, botMark, userMark) {
    this.board = board.slice();
    this.botMark = botMark;
    this.userMark = userMark;
  }

  bestMove() {
    if (!this.board[4]) return 4;

    let bestScore = -Infinity;
    let move = -1;

    for (const cell of this.emptyCells(this.board)) {
      this.board[cell] = this.botMark;
      const score = this.minimax(this.board, false);
      this.board[cell] = '';

      if (score > bestScore) {
        bestScore = score;
        move = cell;
      }
    }

    return move;
  }

  minimax(board, isMax) {
    const result = this.winner(board);
    if (result === this.botMark) return 10;
    if (result === this.userMark) return -10;

    if (this.emptyCells(board).length === 0) return 0;

    if (isMax) {
      let best = -Infinity;
      for (const cell of this.emptyCells(board)) {
        board[cell] = this.botMark;
        const score = this.minimax(board, false);
        board[cell] = '';
        best = Math.max(best, score);
      }
      return best;
    }

    let best = Infinity;
    for (const cell of this.emptyCells(board)) {
      board[cell] = this.userMark;
      const score = this.minimax(board, true);
      board[cell] = '';
      best = Math.min(best, score);
    }
    return best;
  }

  winner(board) {
    for (const [a, b, c] of PATTERNS) {
      if (board[a] !== '' && board[a] === board[b] && board[b] === board[c]) {
        return board[a];
      }
    }
    return null;
  }

  emptyCells(board) {
    const result = [];
    board.forEach((value, index) => {
      if (value === '') result.push(index);
    });
    return result;
  }
}
