/**
 * Sumi Scoreboard data note: progress records reinforce calm repetition rather than punitive scoring.
 * Everything remains local to the learner's browser for the MVP.
 */

export type Confidence = "guessed" | "unsure" | "sure" | "easy";

export type Attempt = {
  itemId: string;
  correct: boolean;
  responseMs: number;
  confidence: Confidence;
  attempts: number;
  correctCount: number;
  lastSeenAt: number;
  nextReviewAt: number;
};

export type PracticeHistory = {
  date: string;
  completed: number;
  correct: number;
};

export type Preferences = {
  darkMode: boolean;
  largeText: boolean;
  reducedMotion: boolean;
};

export type PassageStatus = "not-started" | "reading" | "completed" | "mastered";

export type PassageProgress = {
  passageId: string;
  status: PassageStatus;
  reads: number;
  lastReadAt?: number;
  audioPlays: number;
  vocabularyReviewed: number;
  favorite: boolean;
  difficult: boolean;
};

export type ProgressSnapshot = {
  xp: number;
  streak: number;
  lastPracticeDate: string;
  totalQuestions: number;
  totalCorrect: number;
  totalResponseMs: number;
  attempts: Record<string, Attempt>;
  passages: Record<string, PassageProgress>;
  history: PracticeHistory[];
  preferences: Preferences;
};

export const PROGRESS_KEY = "katakana-gym-progress-v1";

export const defaultProgress: ProgressSnapshot = {
  xp: 420,
  streak: 6,
  lastPracticeDate: "",
  totalQuestions: 22,
  totalCorrect: 19,
  totalResponseMs: 143000,
  attempts: {
    "word-シャンプー": { itemId: "word-シャンプー", correct: false, responseMs: 9300, confidence: "unsure", attempts: 3, correctCount: 1, lastSeenAt: Date.now() - 86400000, nextReviewAt: Date.now() - 1000 },
    "word-コンピューター": { itemId: "word-コンピューター", correct: true, responseMs: 7700, confidence: "guessed", attempts: 2, correctCount: 2, lastSeenAt: Date.now() - 5400000, nextReviewAt: Date.now() + 120000 },
    "word-コーヒー": { itemId: "word-コーヒー", correct: true, responseMs: 3500, confidence: "easy", attempts: 4, correctCount: 4, lastSeenAt: Date.now() - 172800000, nextReviewAt: Date.now() + 259200000 },
    "char-shi": { itemId: "char-shi", correct: false, responseMs: 5400, confidence: "guessed", attempts: 4, correctCount: 2, lastSeenAt: Date.now() - 7200000, nextReviewAt: Date.now() - 1000 },
    "char-tsu": { itemId: "char-tsu", correct: false, responseMs: 6100, confidence: "unsure", attempts: 3, correctCount: 1, lastSeenAt: Date.now() - 86400000, nextReviewAt: Date.now() - 1000 },
    "char-so": { itemId: "char-so", correct: true, responseMs: 4100, confidence: "unsure", attempts: 3, correctCount: 2, lastSeenAt: Date.now() - 86400000, nextReviewAt: Date.now() + 600000 },
  },
  passages: {
    "passage-1": { passageId: "passage-1", status: "completed", reads: 3, lastReadAt: Date.now() - 86400000, audioPlays: 2, vocabularyReviewed: 3, favorite: true, difficult: false },
    "passage-14": { passageId: "passage-14", status: "reading", reads: 1, lastReadAt: Date.now() - 7200000, audioPlays: 1, vocabularyReviewed: 0, favorite: false, difficult: true },
  },
  history: [
    { date: "2026-08-19", completed: 7, correct: 6 },
    { date: "2026-08-20", completed: 10, correct: 8 },
    { date: "2026-08-21", completed: 8, correct: 7 },
    { date: "2026-08-22", completed: 11, correct: 10 },
    { date: "2026-08-23", completed: 6, correct: 5 },
    { date: "2026-08-24", completed: 9, correct: 8 },
  ],
  preferences: { darkMode: false, largeText: false, reducedMotion: false },
};

const todayKey = () => new Date().toISOString().slice(0, 10);

export function loadProgress(): ProgressSnapshot {
  try {
    const parsed = localStorage.getItem(PROGRESS_KEY);
    if (!parsed) return defaultProgress;
    const stored = JSON.parse(parsed) as Partial<ProgressSnapshot>;
    return {
      ...defaultProgress,
      ...stored,
      attempts: { ...defaultProgress.attempts, ...(stored.attempts ?? {}) },
      passages: { ...defaultProgress.passages, ...(stored.passages ?? {}) },
      preferences: { ...defaultProgress.preferences, ...(stored.preferences ?? {}) },
      history: stored.history ?? defaultProgress.history,
    };
  } catch {
    return defaultProgress;
  }
}

export function saveProgress(snapshot: ProgressSnapshot) {
  localStorage.setItem(PROGRESS_KEY, JSON.stringify(snapshot));
}

function nextReview(incorrect: boolean, correctCount: number, confidence: Confidence) {
  if (incorrect || confidence === "guessed") return Date.now() + 60_000;
  if (correctCount <= 1) return Date.now() + 10 * 60_000;
  if (correctCount <= 3) return Date.now() + 24 * 60 * 60_000;
  return Date.now() + 4 * 24 * 60 * 60_000;
}

export function recordPracticeResult(
  snapshot: ProgressSnapshot,
  itemId: string,
  correct: boolean,
  responseMs: number,
  confidence: Confidence,
): ProgressSnapshot {
  const previous = snapshot.attempts[itemId];
  const attempt: Attempt = {
    itemId,
    correct,
    responseMs,
    confidence,
    attempts: (previous?.attempts ?? 0) + 1,
    correctCount: (previous?.correctCount ?? 0) + (correct ? 1 : 0),
    lastSeenAt: Date.now(),
    nextReviewAt: 0,
  };
  attempt.nextReviewAt = nextReview(!correct, attempt.correctCount, confidence);

  const today = todayKey();
  const existingDay = snapshot.history.find((entry) => entry.date === today);
  const history = existingDay
    ? snapshot.history.map((entry) =>
        entry.date === today
          ? { ...entry, completed: entry.completed + 1, correct: entry.correct + (correct ? 1 : 0) }
          : entry,
      )
    : [...snapshot.history.slice(-13), { date: today, completed: 1, correct: correct ? 1 : 0 }];

  const isNewDay = snapshot.lastPracticeDate !== today;
  const previousDate = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
  return {
    ...snapshot,
    xp: snapshot.xp + (correct ? (confidence === "easy" ? 14 : 10) : 3),
    streak: isNewDay ? (snapshot.lastPracticeDate === previousDate ? snapshot.streak + 1 : 1) : snapshot.streak,
    lastPracticeDate: today,
    totalQuestions: snapshot.totalQuestions + 1,
    totalCorrect: snapshot.totalCorrect + (correct ? 1 : 0),
    totalResponseMs: snapshot.totalResponseMs + responseMs,
    attempts: { ...snapshot.attempts, [itemId]: attempt },
    history,
  };
}

export function updatePreferences(snapshot: ProgressSnapshot, preferences: Partial<Preferences>) {
  return { ...snapshot, preferences: { ...snapshot.preferences, ...preferences } };
}

function currentPassage(snapshot: ProgressSnapshot, passageId: string): PassageProgress {
  return snapshot.passages[passageId] ?? { passageId, status: "not-started", reads: 0, audioPlays: 0, vocabularyReviewed: 0, favorite: false, difficult: false };
}

export function updatePassageProgress(
  snapshot: ProgressSnapshot,
  passageId: string,
  updates: Partial<Omit<PassageProgress, "passageId">>,
) {
  const previous = currentPassage(snapshot, passageId);
  return { ...snapshot, passages: { ...snapshot.passages, [passageId]: { ...previous, ...updates, passageId } } };
}

export function markPassageRead(snapshot: ProgressSnapshot, passageId: string, mastered = false) {
  const previous = currentPassage(snapshot, passageId);
  const nextStatus: PassageStatus = mastered ? "mastered" : previous.reads >= 2 ? "completed" : "reading";
  return updatePassageProgress(snapshot, passageId, { status: nextStatus, reads: previous.reads + 1, lastReadAt: Date.now(), difficult: false });
}

export function recordPassageAudio(snapshot: ProgressSnapshot, passageId: string) {
  const previous = currentPassage(snapshot, passageId);
  return updatePassageProgress(snapshot, passageId, { audioPlays: previous.audioPlays + 1, status: previous.status === "not-started" ? "reading" : previous.status });
}

export function recordPassageVocabularyReview(snapshot: ProgressSnapshot, passageId: string) {
  const previous = currentPassage(snapshot, passageId);
  return updatePassageProgress(snapshot, passageId, { vocabularyReviewed: previous.vocabularyReviewed + 1, status: previous.status === "not-started" ? "reading" : previous.status });
}

export function togglePassageFavorite(snapshot: ProgressSnapshot, passageId: string) {
  const previous = currentPassage(snapshot, passageId);
  return updatePassageProgress(snapshot, passageId, { favorite: !previous.favorite });
}

export function togglePassageDifficult(snapshot: ProgressSnapshot, passageId: string) {
  const previous = currentPassage(snapshot, passageId);
  return updatePassageProgress(snapshot, passageId, { difficult: !previous.difficult, status: previous.status === "not-started" ? "reading" : previous.status });
}

export function passageProgress(snapshot: ProgressSnapshot, passageId: string) {
  return currentPassage(snapshot, passageId);
}

export function passageCounts(snapshot: ProgressSnapshot) {
  const values = Object.values(snapshot.passages);
  return {
    completed: values.filter((passage) => passage.status === "completed" || passage.status === "mastered").length,
    favorites: values.filter((passage) => passage.favorite).length,
    difficult: values.filter((passage) => passage.difficult).length,
  };
}

export function accuracy(snapshot: ProgressSnapshot) {
  return snapshot.totalQuestions ? Math.round((snapshot.totalCorrect / snapshot.totalQuestions) * 100) : 0;
}

export function averageSeconds(snapshot: ProgressSnapshot) {
  return snapshot.totalQuestions ? snapshot.totalResponseMs / snapshot.totalQuestions / 1000 : 0;
}

export function levelFromXp(xp: number) {
  return Math.min(10, Math.max(1, Math.floor(xp / 120) + 1));
}

export function masteredCount(snapshot: ProgressSnapshot) {
  return Object.values(snapshot.attempts).filter(
    (attempt) => attempt.correctCount >= 3 && attempt.confidence !== "guessed",
  ).length;
}

export function reviewCount(snapshot: ProgressSnapshot) {
  const now = Date.now();
  return Object.values(snapshot.attempts).filter((attempt) => attempt.nextReviewAt <= now).length;
}
