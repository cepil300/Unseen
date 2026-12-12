export type Language = 'id' | 'en';

export type MoodPreference = 'any' | 'casual' | 'deep' | 'games';

export type PromptCategory = 'icebreaker' | 'would_you_rather' | 'hot_takes';

export type GameType = 'tictactoe' | 'connect4' | 'rps';

export type RpsChoice = 'rock' | 'paper' | 'scissors';

export type ChatEndReason = 'skipped' | 'disconnected' | 'reported' | 'self_skipped';

export interface ChatSessionSummary {
  id: string;
  reason: ChatEndReason;
  partnerCountry: string;
  partnerDistanceKm: number | null;
  durationSeconds: number;
  myMessages: number;
  partnerMessages: number;
  totalMessages: number;
  gamesPlayed: number;
  endedAt: number;
}

export interface ChatMessage {
  id: string;
  sender: 'me' | 'stranger' | 'system';
  text: string;
  translatedText?: string;
  translationLang?: Language;
  timestamp: number;
  kind?: 'text' | 'prompt' | 'socials_reveal' | 'warning' | 'sticker' | 'gif' | 'e2ee';
  stickerId?: string;
  gifId?: string;
  promptCategory?: PromptCategory;
  socialsData?: {
    mySocial: string;
    partnerSocial: string;
  };
}

export interface TicTacToeState {
  type: 'tictactoe';
  board: Array<'X' | 'O' | null>;
  mySymbol: 'X' | 'O';
  currentTurn: 'X' | 'O';
  winner: 'X' | 'O' | 'draw' | null;
}

export interface Connect4State {
  type: 'connect4';
  grid: Array<Array<'R' | 'Y' | null>>;
  myColor: 'R' | 'Y';
  currentTurn: 'R' | 'Y';
  winner: 'R' | 'Y' | 'draw' | null;
  lastMove: { row: number; col: number } | null;
}

export interface RpsState {
  type: 'rps';
  round: number;
  myScore: number;
  partnerScore: number;
  myChoice: RpsChoice | null;
  partnerSubmitted: boolean;
  lastRoundResult: {
    myChoice: RpsChoice;
    partnerChoice: RpsChoice;
    outcome: 'win' | 'lose' | 'draw';
  } | null;
  matchWinner: 'me' | 'partner' | null;
}

export type ActiveGameState = TicTacToeState | Connect4State | RpsState;

export interface SocialSwapStatus {
  unlocked: boolean;
  totalMessages: number;
  requiredMessages: number;
  mySubmitted: boolean;
  partnerRequested: boolean;
  revealed: boolean;
  myHandle?: string;
  partnerHandle?: string;
}

export interface ServerStats {
  onlineCount: number;
  queueCount: number;
  activeChats: number;
}

export interface GeoCoords {
  lat: number;
  lng: number;
}

export type ServerEvent =
  | { type: 'stats'; payload: ServerStats }
  | { type: 'queued'; payload: { position: number; inviteCode?: string } }
  | { type: 'queue_cancelled' }
  | {
      type: 'matched';
      payload: {
        roomId: string;
        partnerCountry: string;
        partnerMood: MoodPreference;
        partnerDistanceKm: number | null;
        openingPrompt: { category: PromptCategory; text: string };
      };
    }
  | { type: 'message'; payload: ChatMessage }
  | { type: 'message_blocked'; payload: { reason: string } }
  | { type: 'typing'; payload: { isTyping: boolean } }
  | { type: 'game_state'; payload: { game: ActiveGameState | null } }
  | { type: 'socials_state'; payload: SocialSwapStatus }
  | { type: 'partner_left'; payload: { reason: 'skipped' | 'disconnected' | 'reported' } }
  | { type: 'banned'; payload: { until: number; reason: string } }
  | { type: 'error'; payload: { message: string } }
  | { type: 'pong' };

export type ClientEvent =
  | { type: 'register'; payload: { browserId: string; country: string; lang?: Language } }
  | { type: 'set_lang'; payload: { lang: Language } }
  | {
      type: 'join_queue';
      payload: {
        country: string;
        mood: MoodPreference;
        inviteCode?: string;
        lang?: Language;
        nearest?: boolean;
        coords?: GeoCoords;
      };
    }
  | { type: 'leave_queue' }
  | { type: 'send_message'; payload: { text: string } }
  | { type: 'send_sticker'; payload: { stickerId: string } }
  | { type: 'send_gif'; payload: { gifId: string } }
  | { type: 'typing'; payload: { isTyping: boolean } }
  | { type: 'send_prompt'; payload: { category: PromptCategory } }
  | { type: 'start_game'; payload: { gameType: GameType } }
  | { type: 'game_move'; payload: { gameType: GameType; index?: number; col?: number; choice?: RpsChoice } }
  | { type: 'game_rematch' }
  | { type: 'close_game' }
  | { type: 'submit_social'; payload: { platform: string; handle: string } }
  | { type: 'skip_chat' }
  | { type: 'report_partner'; payload: { reason: string } }
  | { type: 'ping' };
