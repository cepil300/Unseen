import { RotateCcw, X, Circle, Scissors, ArrowDown, Check, Minus } from 'lucide-react';
import type { ActiveGameState, Language, RpsChoice } from '../../shared/types.ts';
import { getCopy } from '../i18n/translations.ts';

interface MiniGamesPanelProps {
  lang: Language;
  game: ActiveGameState;
  disabled: boolean;
  onTicTacToeMove: (index: number) => void;
  onConnect4Move: (col: number) => void;
  onRpsMove: (choice: RpsChoice) => void;
  onRematch: () => void;
  onClose: () => void;
}

function RpsIcon({ choice, className = 'w-5 h-5' }: { choice: RpsChoice; className?: string }) {
  if (choice === 'rock') {
    return (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={className}
        aria-hidden="true"
      >
        <path d="M8.5 7.5a2 2 0 0 1 3-1.7 2 2 0 0 1 3.3.2 2 2 0 0 1 3.2 1.6v5.4a5.5 5.5 0 0 1-5.5 5.5h-1A5.5 5.5 0 0 1 6 13v-3a2.5 2.5 0 0 1 2.5-2.5Z" />
        <path d="M9 12.5h5.5" />
      </svg>
    );
  }
  if (choice === 'paper') {
    return (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={className}
        aria-hidden="true"
      >
        <rect x="6" y="4" width="12" height="16" rx="2" />
        <path d="M9.5 9h5" />
        <path d="M9.5 13h5" />
        <path d="M9.5 17h3" />
      </svg>
    );
  }
  return <Scissors className={className} aria-hidden="true" />;
}

const TTT_WIN_LINES: ReadonlyArray<readonly [number, number, number]> = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6],
];

function getTicTacToeWinningLine(
  board: ReadonlyArray<'X' | 'O' | null>,
): readonly [number, number, number] | null {
  for (const line of TTT_WIN_LINES) {
    const [a, b, c] = line;
    if (board[a] && board[a] === board[b] && board[a] === board[c]) {
      return line;
    }
  }
  return null;
}

function getConnect4WinningCells(grid: ReadonlyArray<ReadonlyArray<'R' | 'Y' | null>>): Set<string> {
  const rows = grid.length;
  const cols = grid[0]?.length ?? 0;
  const winners = new Set<string>();
  const dirs = [
    [0, 1],
    [1, 0],
    [1, 1],
    [1, -1],
  ] as const;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const color = grid[r][c];
      if (!color) continue;
      for (const [dr, dc] of dirs) {
        const line: [number, number][] = [[r, c]];
        for (let step = 1; step < 4; step++) {
          const nr = r + dr * step;
          const nc = c + dc * step;
          if (nr < 0 || nr >= rows || nc < 0 || nc >= cols || grid[nr][nc] !== color) break;
          line.push([nr, nc]);
        }
        if (line.length === 4) {
          for (const [wr, wc] of line) {
            winners.add(`${wr}-${wc}`);
          }
        }
      }
    }
  }
  return winners;
}

export function MiniGamesPanel({
  lang,
  game,
  disabled,
  onTicTacToeMove,
  onConnect4Move,
  onRpsMove,
  onRematch,
  onClose,
}: MiniGamesPanelProps) {
  const gCopy = getCopy(lang).games;
  const tttWinLine = game.type === 'tictactoe' ? getTicTacToeWinningLine(game.board) : null;
  const c4WinCells = game.type === 'connect4' ? getConnect4WinningCells(game.grid) : null;

  return (
    <div className="bg-white/90 dark:bg-[#1A1A1A] rounded-2xl p-3 sm:p-5">
      <div className="flex items-center justify-between gap-2 sm:gap-4 pb-2 mb-2.5 sm:pb-3 sm:mb-4 border-b border-black/[0.06] dark:border-white/[0.08]">
        <div className="min-w-0">
          <h3 className="font-display text-sm sm:text-base font-semibold text-[#111111] dark:text-[#F3F3F1] truncate">
            {gCopy.titles[game.type]}
          </h3>

          {game.type === 'tictactoe' && (
            <p className="text-[11px] sm:text-xs text-[#666662] dark:text-[#A1A1AA] mt-0.5 leading-snug flex flex-wrap items-center gap-x-1">
              <span>{gCopy.you}:</span>
              <span
                className={`inline-flex items-center gap-0.5 font-semibold ${
                  game.mySymbol === 'O'
                    ? 'text-[#2563EB] dark:text-[#60A5FA]'
                    : 'text-[#111111] dark:text-[#F3F3F1]'
                }`}
              >
                {game.mySymbol}
              </span>
              <span aria-hidden="true">·</span>
              <span
                className={
                  game.winner === game.mySymbol
                    ? 'font-semibold text-[#16A34A] dark:text-[#4ADE80]'
                    : game.winner && game.winner !== 'draw'
                      ? 'font-semibold text-[#DC2626] dark:text-[#F87171]'
                      : !game.winner && game.currentTurn === game.mySymbol
                        ? 'font-medium text-[#111111] dark:text-[#F3F3F1]'
                        : ''
                }
              >
                {game.winner === 'draw'
                  ? gCopy.tttDraw
                  : game.winner
                    ? game.winner === game.mySymbol
                      ? gCopy.tttWin
                      : gCopy.tttLose
                    : game.currentTurn === game.mySymbol
                      ? gCopy.tttYourTurn
                      : gCopy.tttWaitTurn}
              </span>
            </p>
          )}

          {game.type === 'connect4' && (
            <p className="text-[11px] sm:text-xs text-[#666662] dark:text-[#A1A1AA] mt-0.5 leading-snug flex flex-wrap items-center gap-x-1.5">
              <span className="inline-flex items-center gap-1">
                <span>{gCopy.c4Piece}:</span>
                <span
                  aria-hidden="true"
                  className={`inline-block w-2.5 h-2.5 rounded-full ${
                    game.myColor === 'R'
                      ? 'bg-[#111111] dark:bg-[#F3F3F1]'
                      : 'bg-[#2563EB] dark:bg-[#60A5FA]'
                  }`}
                />
                <span className="font-semibold text-[#111111] dark:text-[#F3F3F1]">
                  {game.myColor === 'R' ? gCopy.c4Red : gCopy.c4Yellow}
                </span>
              </span>
              <span aria-hidden="true">·</span>
              <span
                className={
                  game.winner === game.myColor
                    ? 'font-semibold text-[#16A34A] dark:text-[#4ADE80]'
                    : game.winner && game.winner !== 'draw'
                      ? 'font-semibold text-[#DC2626] dark:text-[#F87171]'
                      : !game.winner && game.currentTurn === game.myColor
                        ? 'font-medium text-[#111111] dark:text-[#F3F3F1]'
                        : ''
                }
              >
                {game.winner === 'draw'
                  ? gCopy.c4Draw
                  : game.winner
                    ? game.winner === game.myColor
                      ? gCopy.c4Win
                      : gCopy.c4Lose
                    : game.currentTurn === game.myColor
                      ? gCopy.c4YourTurn
                      : gCopy.c4WaitTurn}
              </span>
            </p>
          )}

          {game.type === 'rps' && (
            <p className="text-[11px] sm:text-xs text-[#666662] dark:text-[#A1A1AA] mt-0.5 font-mono leading-snug tabular-nums">
              {gCopy.rpsScore(game.round, game.myScore, game.partnerScore)}
            </p>
          )}
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={onRematch}
            disabled={disabled}
            className="min-h-[40px] px-2.5 sm:px-3 py-1.5 text-xs font-medium text-[#111111] dark:text-[#F3F3F1] bg-[#E5E8EF]/80 dark:bg-[#262626] hover:bg-[#D7DCE6] dark:hover:bg-[#303030] rounded-xl transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 disabled:opacity-50 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>{gCopy.rematch}</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close game"
            className="min-h-[40px] min-w-[40px] flex items-center justify-center text-[#666662] dark:text-[#A1A1AA] hover:text-[#111111] dark:hover:text-[#F3F3F1] rounded-xl hover:bg-[#E5E8EF]/80 dark:hover:bg-[#262626] transition-colors shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {game.type === 'tictactoe' && (
        <div className="flex flex-col items-center">
          <div className="w-[min(180px,52vw)] sm:w-[236px] aspect-square grid grid-cols-3 grid-rows-3 gap-1.5 sm:gap-2">
            {game.board.map((cell, idx) => {
              const canPlay =
                !disabled && !game.winner && game.currentTurn === game.mySymbol && cell === null;
              const isWinCell = tttWinLine ? tttWinLine.includes(idx) : false;
              const dimOnFinish = Boolean(tttWinLine && !isWinCell);
              return (
                <button
                  key={idx}
                  type="button"
                  disabled={!canPlay}
                  onClick={() => onTicTacToeMove(idx)}
                  aria-label={`Cell ${idx + 1}${cell ? ` ${cell}` : ''}`}
                  className={`w-full h-full rounded-xl font-display font-bold flex items-center justify-center transition-colors touch-manipulation select-none ${
                    isWinCell
                      ? cell === 'O'
                        ? 'bg-[#2563EB]/20 text-[#2563EB] dark:text-[#60A5FA] ring-2 ring-[#2563EB]/75 dark:ring-[#60A5FA]/75'
                        : 'bg-[#111111]/15 dark:bg-[#F3F3F1]/20 text-[#111111] dark:text-[#F3F3F1] ring-2 ring-[#111111]/65 dark:ring-[#F3F3F1]/65'
                      : cell === 'X'
                        ? `bg-[#111111]/8 dark:bg-[#262626] text-[#111111] dark:text-[#F3F3F1] ${dimOnFinish ? 'opacity-45' : ''}`
                        : cell === 'O'
                          ? `bg-[#2563EB]/12 text-[#2563EB] dark:text-[#60A5FA] ${dimOnFinish ? 'opacity-45' : ''}`
                          : canPlay
                            ? 'bg-[#E5E8EF]/75 dark:bg-[#0F0F0F] hover:bg-[#DCE1EB] dark:hover:bg-[#222222] active:scale-[0.97] cursor-pointer'
                            : 'bg-[#E5E8EF]/45 dark:bg-[#0F0F0F]/70 opacity-65'
                  }`}
                >
                  {cell === 'X' && <X className="w-6 h-6 sm:w-7 sm:h-7 stroke-[2.35]" />}
                  {cell === 'O' && <Circle className="w-5 h-5 sm:w-6 sm:h-6 stroke-[2.35]" />}
                </button>
              );
            })}
          </div>
          {game.winner && (
            <button
              type="button"
              onClick={onRematch}
              disabled={disabled}
              className="mt-2.5 sm:mt-4 min-h-[40px] px-5 py-2 text-xs font-semibold bg-[#111111] dark:bg-[#F3F3F1] text-[#FAFAFA] dark:text-[#0F0F0F] rounded-xl hover:opacity-90 transition-opacity whitespace-nowrap cursor-pointer"
            >
              {gCopy.newRound}
            </button>
          )}
        </div>
      )}

      {game.type === 'connect4' && (
        <div className="flex flex-col items-center">
          <div className="grid grid-cols-7 gap-1 sm:gap-1.5 w-[min(220px,64vw)] sm:w-[310px] mb-1 sm:mb-1.5 px-1.5 sm:px-2.5">
            {Array.from({ length: 7 }, (_, col) => {
              const colFull = game.grid[0][col] !== null;
              const canDrop =
                !disabled && !game.winner && game.currentTurn === game.myColor && !colFull;
              return (
                <button
                  key={col}
                  type="button"
                  disabled={!canDrop}
                  onClick={() => onConnect4Move(col)}
                  className={`h-7 sm:h-9 rounded-lg transition-colors flex items-center justify-center touch-manipulation select-none ${
                    canDrop
                      ? 'bg-[#E5E8EF]/80 dark:bg-[#262626] hover:bg-[#111111] hover:text-white dark:hover:bg-[#F3F3F1] dark:hover:text-[#0F0F0F] active:scale-95 text-[#111111] dark:text-[#F3F3F1] cursor-pointer'
                      : 'text-[#8C8C86] dark:text-[#737373] opacity-25 cursor-default'
                  }`}
                  aria-label={`Column ${col + 1}`}
                >
                  <ArrowDown className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                </button>
              );
            })}
          </div>

          <div className="w-[min(220px,64vw)] sm:w-[310px] aspect-[7/6] grid grid-cols-7 grid-rows-6 gap-1 sm:gap-1.5 p-1.5 sm:p-2.5 rounded-2xl bg-[#E5E8EF] dark:bg-[#262626]">
            {game.grid.map((row, rIdx) =>
              row.map((cell, cIdx) => {
                const key = `${rIdx}-${cIdx}`;
                const isLast =
                  !game.winner && game.lastMove?.row === rIdx && game.lastMove?.col === cIdx;
                const isWinCell = c4WinCells ? c4WinCells.has(key) : false;
                const dimOnFinish = Boolean(c4WinCells && c4WinCells.size > 0 && !isWinCell && cell);
                return (
                  <button
                    key={key}
                    type="button"
                    disabled={
                      disabled ||
                      Boolean(game.winner) ||
                      game.currentTurn !== game.myColor ||
                      game.grid[0][cIdx] !== null
                    }
                    onClick={() => onConnect4Move(cIdx)}
                    aria-label={`Row ${rIdx + 1} Col ${cIdx + 1}`}
                    className={`w-full h-full rounded-full transition-all touch-manipulation select-none ${
                      cell === 'R'
                        ? 'bg-[#111111] dark:bg-[#F3F3F1]'
                        : cell === 'Y'
                          ? 'bg-[#2563EB] dark:bg-[#60A5FA]'
                          : 'bg-white dark:bg-[#0F0F0F]'
                    } ${dimOnFinish ? 'opacity-35' : ''} ${
                      isWinCell
                        ? 'ring-2 ring-offset-1 ring-offset-[#E5E8EF] dark:ring-offset-[#262626] ring-[#16A34A] dark:ring-[#4ADE80] scale-[1.04]'
                        : isLast
                          ? cell === 'Y'
                            ? 'ring-2 ring-offset-1 ring-offset-[#E5E8EF] dark:ring-offset-[#262626] ring-[#111111]/75 dark:ring-[#F3F3F1]/85'
                            : 'ring-2 ring-offset-1 ring-offset-[#E5E8EF] dark:ring-offset-[#262626] ring-[#2563EB] dark:ring-[#60A5FA]'
                          : ''
                    }`}
                  />
                );
              }),
            )}
          </div>

          {game.winner && (
            <button
              type="button"
              onClick={onRematch}
              disabled={disabled}
              className="mt-2.5 sm:mt-4 min-h-[40px] px-5 py-2 text-xs font-semibold bg-[#111111] dark:bg-[#F3F3F1] text-[#FAFAFA] dark:text-[#0F0F0F] rounded-xl hover:opacity-90 transition-opacity whitespace-nowrap cursor-pointer"
            >
              {gCopy.playAgain}
            </button>
          )}
        </div>
      )}

      {game.type === 'rps' && (
        <div className="space-y-3 sm:space-y-4">
          {game.lastRoundResult && (
            <div className="px-3 py-2 sm:px-3.5 sm:py-2.5 rounded-xl bg-[#E5E8EF]/65 dark:bg-[#0F0F0F] flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2 min-w-0">
                <span className="inline-flex items-center gap-1 font-medium text-[#111111] dark:text-[#F3F3F1]">
                  <RpsIcon choice={game.lastRoundResult.myChoice} className="w-3.5 h-3.5 shrink-0" />
                  <span>{gCopy.rpsChoices[game.lastRoundResult.myChoice]}</span>
                </span>
                <span className="text-[#8C8C86] dark:text-[#737373] text-[11px]" aria-hidden="true">
                  vs
                </span>
                <span className="inline-flex items-center gap-1 text-[#666662] dark:text-[#A1A1AA]">
                  <RpsIcon
                    choice={game.lastRoundResult.partnerChoice}
                    className="w-3.5 h-3.5 shrink-0"
                  />
                  <span>{gCopy.rpsChoices[game.lastRoundResult.partnerChoice]}</span>
                </span>
              </div>
              <span
                className={`inline-flex items-center gap-1 font-semibold whitespace-nowrap ${
                  game.lastRoundResult.outcome === 'win'
                    ? 'text-[#16A34A] dark:text-[#4ADE80]'
                    : game.lastRoundResult.outcome === 'lose'
                      ? 'text-[#DC2626] dark:text-[#F87171]'
                      : 'text-[#666662] dark:text-[#A1A1AA]'
                }`}
              >
                {game.lastRoundResult.outcome === 'win' && <Check className="w-3.5 h-3.5" />}
                {game.lastRoundResult.outcome === 'draw' && <Minus className="w-3.5 h-3.5" />}
                <span>
                  {game.lastRoundResult.outcome === 'win'
                    ? gCopy.rpsRoundWin
                    : game.lastRoundResult.outcome === 'lose'
                      ? gCopy.rpsRoundLose
                      : gCopy.rpsRoundDraw}
                </span>
              </span>
            </div>
          )}

          {game.matchWinner ? (
            <div className="text-center py-1.5 sm:py-2 space-y-2.5 sm:space-y-3">
              <p className="font-display text-sm sm:text-base font-semibold text-[#111111] dark:text-[#F3F3F1]">
                {game.matchWinner === 'me' ? gCopy.rpsMatchWin : gCopy.rpsMatchLose}
              </p>
              <button
                type="button"
                onClick={onRematch}
                disabled={disabled}
                className="min-h-[40px] px-5 py-2 text-xs font-semibold bg-[#111111] dark:bg-[#F3F3F1] text-[#FAFAFA] dark:text-[#0F0F0F] rounded-xl hover:opacity-90 transition-opacity whitespace-nowrap cursor-pointer"
              >
                {gCopy.newMatch}
              </button>
            </div>
          ) : (
            <div className="space-y-2.5 sm:space-y-3">
              <div className="grid grid-cols-3 gap-1.5 sm:gap-2">
                {(['rock', 'paper', 'scissors'] as RpsChoice[]).map((choice) => {
                  const selected = game.myChoice === choice;
                  return (
                    <button
                      key={choice}
                      type="button"
                      disabled={disabled || game.myChoice !== null}
                      onClick={() => onRpsMove(choice)}
                      className={`min-h-[58px] sm:min-h-[50px] px-2 sm:px-3 py-2 rounded-xl text-xs sm:text-sm font-medium flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-2 transition-colors whitespace-nowrap touch-manipulation select-none cursor-pointer ${
                        selected
                          ? 'bg-[#111111] dark:bg-[#F3F3F1] text-[#FAFAFA] dark:text-[#0F0F0F]'
                          : 'bg-[#E5E8EF]/75 dark:bg-[#0F0F0F] hover:bg-[#DCE1EB] dark:hover:bg-[#222222] active:scale-[0.97] text-[#111111] dark:text-[#F3F3F1] disabled:opacity-45'
                      }`}
                    >
                      <RpsIcon choice={choice} className="w-4 h-4 sm:w-4 sm:h-4 shrink-0" />
                      <span>{gCopy.rpsChoices[choice]}</span>
                    </button>
                  );
                })}
              </div>
              <p className="text-[11px] sm:text-xs text-[#666662] dark:text-[#A1A1AA] text-center leading-snug">
                {game.myChoice
                  ? game.partnerSubmitted
                    ? gCopy.rpsWaitReveal
                    : gCopy.rpsYouPicked(gCopy.rpsChoices[game.myChoice])
                  : game.partnerSubmitted
                    ? gCopy.rpsPartnerReady
                    : gCopy.rpsPickPrompt}
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
