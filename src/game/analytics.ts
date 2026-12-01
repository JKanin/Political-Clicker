const COUNTER_ID = 114793194;
export const GAME_VERSION = '1.0.0';

type Params = Record<string, string | number>;

declare global {
  interface Window {
    ym?: (id: number, method: string, ...args: unknown[]) => void;
  }
}

let attemptId: string | null = null;
let maxPhase = 1;
let reachedPhases = new Set<number>();
let firstClickSent = false;

function makeId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') return crypto.randomUUID();
  // randomUUID недоступен на http (например, при открытии dev-сервера по IP в сети)
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

export function track(goal: string, params: Params = {}): void {
  const payload = { game_version: GAME_VERSION, attempt_id: attemptId ?? '', ...params };
  try {
    if (!COUNTER_ID) {
      if (import.meta.env.DEV) console.debug('[analytics]', goal, payload);
      return;
    }
    window.ym?.(COUNTER_ID, 'reachGoal', goal, payload);
  } catch {
    // аналитика не должна ломать игру
  }
}

export function beginAttempt(resumed: boolean): boolean {
  if (attemptId !== null) return false;
  attemptId = makeId();
  maxPhase = 1;
  reachedPhases = new Set<number>();
  firstClickSent = false;
  track('game_start', { resumed: resumed ? 1 : 0 });
  return true;
}

export function endAttempt(): void {
  attemptId = null;
}

/** Наибольшая фаза, достигнутая в текущей попытке (1, 2 или 3). */
export function currentPhase(): number {
  return maxPhase;
}

/** Отправляет phase_started один раз за попытку для каждой фазы. */
export function reachPhase(phase: 2 | 3, seconds: number): void {
  if (reachedPhases.has(phase)) return;
  reachedPhases.add(phase);
  maxPhase = Math.max(maxPhase, phase);
  track('phase_started', { phase, seconds });
}

/** Отправляет first_click один раз за попытку. */
export function firstClick(seconds: number): void {
  if (firstClickSent) return;
  firstClickSent = true;
  track('first_click', { seconds });
}