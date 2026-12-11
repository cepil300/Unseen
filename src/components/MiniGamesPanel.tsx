import { RotateCcw, X, Circle, Hand, Scissors, FileText } from 'lucide-react';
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

function RpsIcon({ choice }: { choice: RpsChoice }) {
  if (choice === 'rock') return <Hand className="w-4 h-4" />;
  if (choice === 'paper') return <FileText className="w-4 h-4" />;
  return <Scissors className="w-4 h-4" />;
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

  return (
    <div className="bg-[#F2F2EF] dark:bg-[#141412] rounded-2xl p-4 sm:p-5">
      <div className="flex items-center justify-between gap-4 pb-3 mb-4 border-b border-black/[0.06] dark:border-white/[0.06]">
        <div className="min-w-0">
          <h3 className="font-display text-base font-semibold text-[#111111] dark:text-[#F3F3F1] truncate">
            {gCopy.titles[game.type]}
          </h3>
          {game.type === 'tictactoe' && (
            <p className="text-xs text-[#666662] dark:text-[#969690] mt-0.5">
              {gCopy.you}: <span className="font-semibold">{game.mySymbol}</span>
              <span aria-hidden="true"> · </span>
              {game.winner === 'draw'
                ? gCopy.tttDraw
                : game.winner
                  ? game.winner === game.mySymbol
                    ? gCopy.tttWin
                    : gCopy.tttLose
                  : game.currentTurn === game.mySymbol
                    ? gCopy.tttYourTurn
                    : gCopy.tttWaitTurn}
            </p>
          )}
          {game.type === 'connect4' && (
            <p className="text-xs text-[#666662] dark:text-[#969690] mt-0.5">
              {gCopy.c4Piece}:{' '}
              <span className="font-semibold">
                {game.myColor === 'R' ? gCopy.c4Red : gCopy.c4Yellow}
              </span>
              <span aria-hidden="true"> · </span>
              {game.winner === 'draw'
                ? gCopy.c4Draw
                : game.winner
                  ? game.winner === game.myColor
                    ? gCopy.c4Win
                    : gCopy.c4Lose
                  : game.currentTurn === game.myColor
                    ? gCopy.c4YourTurn
                    : gCopy.c4WaitTurn}
            </p>
          )}
          {game.type === 'rps' && (
            <p className="text-xs text-[#666662] dark:text-[#969690] mt-0.5 font-mono">
              {gCopy.rpsScore(game.round, game.myScore, game.partnerScore)}
            </p>
          )}
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={onRematch}
            disabled={disabled}
            className="min-h-[40px] px-3 py-1.5 text-xs font-medium text-[#111111] dark:text-[#F3F3F1] bg-[#E7E7E3] dark:bg-[#1F1F1C] hover:bg-[#DCDCD7] dark:hover:bg-[#292925] rounded-xl transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 disabled:opacity-50 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>{gCopy.rematch}</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close game"
            className="min-h-[40px] min-w-[40px] flex items-center justify-center text-[#666662] dark:text-[#969690] hover:text-[#111111] dark:hover:text-[#F3F3F1] rounded-xl hover:bg-[#E7E7E3] dark:hover:bg-[#1F1F1C] transition-colors shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {game.type === 'tictactoe' && (
        <div className="flex flex-col items-center">
          <div className="grid grid-cols-3 gap-2 w-full max-w-[240px]">
            {game.board.map((cell, idx) => {
              const canPlay =
                !disabled && !game.winner && game.currentTurn === game.mySymbol && cell === null;
              return (
                <button
                  key={idx}
                  type="button"
                  disabled={!canPlay}
                  onClick={() => onTicTacToeMove(idx)}
                  aria-label={`Cell ${idx + 1}${cell ? ` ${cell}` : ''}`}
                  className={`aspect-square rounded-xl text-2xl font-display font-bold flex items-center justify-center transition-colors min-h-[64px] ${
                    cell === 'X'
                      ? 'bg-[#111111]/8 dark:bg-[#F3F3F1]/10 text-[#111111] dark:text-[#F3F3F1]'
                      : cell === 'O'
                        ? 'bg-[#2563EB]/12 text-[#2563EB] dark:text-[#60A5FA]'
                        : canPlay
                          ? 'bg-[#FAFAFA] dark:bg-[#0B0B0B] hover:bg-white dark:hover:bg-[#1C1C19] cursor-pointer'
                          : 'bg-[#FAFAFA]/70 dark:bg-[#0B0B0B]/70 opacity-65'
                  }`}
                >
                  {cell === 'X' && <X className="w-7 h-7 stroke-[2.25]" />}
                  {cell === 'O' && <Circle className="w-6 h-6 stroke-[2.25]" />}
                </button>
              );
            })}
          </div>
          {game.winner && (
            <button
              type="button"
              onClick={onRematch}
              disabled={disabled}
              className="mt-4 min-h-[40px] px-5 py-2 text-xs font-semibold bg-[#111111] dark:bg-[#F3F3F1] text-[#FAFAFA] dark:text-[#0B0B0B] rounded-xl hover:opacity-90 transition-opacity whitespace-nowrap cursor-pointer"
            >
              {gCopy.newRound}
            </button>
          )}
        </div>
      )}

      {game.type === 'connect4' && (
        <div className="flex flex-col items-center">
          <div className="grid grid-cols-7 gap-1.5 w-full max-w-[320px] mb-1.5">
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
                  className={`min-h-[36px] text-xs font-mono rounded-lg transition-colors flex items-center justify-center ${
                    canDrop
                      ? 'bg-[#E7E7E3] dark:bg-[#1F1F1C] hover:bg-[#111111] hover:text-white dark:hover:bg-[#F3F3F1] dark:hover:text-[#0B0B0B] text-[#111111] dark:text-[#F3F3F1] cursor-pointer'
                      : 'text-[#8C8C86] opacity-35 cursor-default'
                  }`}
                  aria-label={`Column ${col + 1}`}
                >
                  ↓
                </button>
              );
            })}
          </div>
          <div className="grid grid-cols-7 gap-1.5 p-2.5 rounded-2xl bg-[#E7E7E3] dark:bg-[#1F1F1C] w-full max-w-[320px]">
            {game.grid.map((row, rIdx) =>
              row.map((cell, cIdx) => {
                const isLast = game.lastMove?.row === rIdx && game.lastMove?.col === cIdx;
                return (
                  <button
                    key={`${rIdx}-${cIdx}`}
                    type="button"
                    disabled={
                      disabled ||
                      Boolean(game.winner) ||
                      game.currentTurn !== game.myColor ||
                      game.grid[0][cIdx] !== null
                    }
                    onClick={() => onConnect4Move(cIdx)}
                    aria-label={`Row ${rIdx + 1} Col ${cIdx + 1}`}
                    className={`aspect-square rounded-full transition-transform ${
                      cell === 'R'
                        ? 'bg-[#111111] dark:bg-[#F3F3F1]'
                        : cell === 'Y'
                          ? 'bg-[#2563EB] dark:bg-[#60A5FA]'
                          : 'bg-[#FAFAFA] dark:bg-[#0B0B0B]'
                    } ${isLast ? 'ring-2 ring-offset-1 ring-[#2563EB] dark:ring-[#60A5FA]' : ''}`}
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
              className="mt-4 min-h-[40px] px-5 py-2 text-xs font-semibold bg-[#111111] dark:bg-[#F3F3F1] text-[#FAFAFA] dark:text-[#0B0B0B] rounded-xl hover:opacity-90 transition-opacity whitespace-nowrap cursor-pointer"
            >
              {gCopy.playAgain}
            </button>
          )}
        </div>
      )}

      {game.type === 'rps' && (
        <div className="space-y-4">
          {game.lastRoundResult && (
            <div className="px-3.5 py-2.5 rounded-xl bg-[#FAFAFA] dark:bg-[#0B0B0B] text-xs flex flex-wrap items-center justify-between gap-2">
              <span>
                {gCopy.rpsPrevRound(
                  gCopy.rpsChoices[game.lastRoundResult.myChoice],
                  gCopy.rpsChoices[game.lastRoundResult.partnerChoice],
                )}
              </span>
              <span className="font-semibold">
                {game.lastRoundResult.outcome === 'win'
                  ? gCopy.rpsRoundWin
                  : game.lastRoundResult.outcome === 'lose'
                    ? gCopy.rpsRoundLose
                    : gCopy.rpsRoundDraw}
              </span>
            </div>
          )}

          {game.matchWinner ? (
            <div className="text-center py-2 space-y-3">
              <p className="font-display text-base font-semibold">
                {game.matchWinner === 'me' ? gCopy.rpsMatchWin : gCopy.rpsMatchLose}
              </p>
              <button
                type="button"
                onClick={onRematch}
                disabled={disabled}
                className="min-h-[40px] px-5 py-2 text-xs font-semibold bg-[#111111] dark:bg-[#F3F3F1] text-[#FAFAFA] dark:text-[#0B0B0B] rounded-xl hover:opacity-90 transition-opacity whitespace-nowrap cursor-pointer"
              >
                {gCopy.newMatch}
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="grid grid-cols-3 gap-2">
                {(['rock', 'paper', 'scissors'] as RpsChoice[]).map((choice) => {
                  const selected = game.myChoice === choice;
                  return (
                    <button
                      key={choice}
                      type="button"
                      disabled={disabled || game.myChoice !== null}
                      onClick={() => onRpsMove(choice)}
                      className={`min-h-[48px] px-2.5 sm:px-3 py-2.5 rounded-xl text-xs sm:text-sm font-medium flex items-center justify-center gap-1.5 sm:gap-2 transition-colors whitespace-nowrap cursor-pointer ${
                        selected
                          ? 'bg-[#111111] dark:bg-[#F3F3F1] text-[#FAFAFA] dark:text-[#0B0B0B]'
                          : 'bg-[#FAFAFA] dark:bg-[#0B0B0B] hover:bg-white dark:hover:bg-[#1C1C19] text-[#111111] dark:text-[#F3F3F1] disabled:opacity-50'
                      }`}
                    >
                      <RpsIcon choice={choice} />
                      <span>{gCopy.rpsChoices[choice]}</span>
                    </button>
                  );
                })}
              </div>
              <p className="text-xs text-[#666662] dark:text-[#969690] text-center">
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
