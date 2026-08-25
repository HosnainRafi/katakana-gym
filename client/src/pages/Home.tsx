/**
 * Sumi Scoreboard: a calm editorial training board where oversized Japanese reading comes first.
 * The asymmetrical rail, grid rules, vermilion stamps, and short one-action cards reinforce small wins.
 */
import {
  ArrowLeft,
  ArrowRight,
  BarChart3,
  Brain,
  BookOpen,
  ChevronRight,
  Flame,
  Headphones,
  Home as HomeIcon,
  Keyboard,
  Menu,
  Moon,
  RotateCcw,
  Settings2,
  Sparkles,
  Target,
  TimerReset,
  Trophy,
  Volume2,
  X,
  Zap,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  characterQuestions,
  sentences,
  type CharacterQuestion,
  type Sentence,
  type Word,
  words,
} from "@/lib/learning-data";
import { dailyPassages, type DailyPassage } from "@/lib/daily-life-data";
import { DailyLifeLibrary, PassageReader } from "@/components/DailyLifeLibrary";
import {
  accuracy,
  averageSeconds,
  levelFromXp,
  loadProgress,
  masteredCount,
  recordPracticeResult,
  reviewCount,
  saveProgress,
  updatePreferences,
  type Confidence,
  type ProgressSnapshot,
} from "@/lib/progress";

const heroAsset = "/manus-storage/katakana-gym-hero_df99dc2b.png";
const surfaceAsset = "/manus-storage/katakana-gym-practice-surface_0ff2b004.png";
const progressAsset = "/manus-storage/katakana-gym-progress-collage_e777f0ef.png";
const logoAsset = "/manus-storage/katakana-gym-logo_b57d203d.png";

type PracticeKind = "characters" | "words" | "fearless" | "sentences" | "daily" | "review";
type CharacterItem = { type: "character"; data: CharacterQuestion };
type WordItem = { type: "word"; data: Word };
type SentenceItem = { type: "sentence"; data: Sentence };
type PracticeItem = CharacterItem | WordItem | SentenceItem;

type ResultState = { correct: boolean; responseMs: number } | null;

const navigation = [
  { label: "Today", icon: HomeIcon, id: "today" },
  { label: "Practice", icon: Brain, id: "practice" },
  { label: "Daily Life", icon: BookOpen, id: "daily-life" },
  { label: "Review", icon: RotateCcw, id: "review" },
  { label: "Progress", icon: BarChart3, id: "progress" },
];

const confidenceOptions: { value: Confidence; label: string; detail: string }[] = [
  { value: "guessed", label: "I guessed", detail: "Bring it back soon" },
  { value: "unsure", label: "Not sure", detail: "Keep it in rhythm" },
  { value: "sure", label: "Pretty sure", detail: "Nice and steady" },
  { value: "easy", label: "Easy!", detail: "Let it graduate" },
];

function normalize(value: string) {
  return value.toLowerCase().replace(/[\s\-_]/g, "").replace(/[āâ]/g, "aa").replace(/[īî]/g, "ii").replace(/[ūû]/g, "uu").replace(/[ēê]/g, "ee").replace(/[ōô]/g, "ou");
}

function wordItem(data: Word): WordItem {
  return { type: "word", data };
}

function sentenceItem(data: Sentence): SentenceItem {
  return { type: "sentence", data };
}

function characterItem(data: CharacterQuestion): CharacterItem {
  return { type: "character", data };
}

function sessionFor(kind: PracticeKind, progress: ProgressSnapshot): PracticeItem[] {
  const weakIds = Object.values(progress.attempts)
    .filter((attempt) => !attempt.correct || attempt.confidence === "guessed")
    .sort((a, b) => a.nextReviewAt - b.nextReviewAt)
    .map((attempt) => attempt.itemId);
  const weakCharacters = characterQuestions.filter((item) => weakIds.includes(`char-${item.id}`));
  const weakWords = words.filter((item) => weakIds.includes(item.id));

  if (kind === "characters") return characterQuestions.slice(0, 8).map(characterItem);
  if (kind === "words") return words.filter((item) => item.difficulty <= 2).slice(0, 8).map(wordItem);
  if (kind === "fearless") return ["コンピューター", "レストラン", "エレベーター", "ミュージアム", "スマートフォン"].map((jp) => wordItem(words.find((item) => item.japanese === jp)!));
  if (kind === "sentences") return sentences.slice(0, 6).map(sentenceItem);
  if (kind === "review") return [...weakCharacters.map(characterItem), ...weakWords.map(wordItem), ...sentences.slice(12, 14).map(sentenceItem)].slice(0, 8);
  return [
    ...characterQuestions.slice(0, 3).map(characterItem),
    ...["バス", "テレビ", "コーヒー", "スーパー", "タクシー"].map((jp) => wordItem(words.find((item) => item.japanese === jp)!)),
    ...sentences.slice(3, 5).map(sentenceItem),
  ];
}

function itemId(item: PracticeItem) {
  if (item.type === "character") return `char-${item.data.id}`;
  return item.data.id;
}

function answerFor(item: PracticeItem) {
  if (item.type === "character") return item.data.answer;
  return item.data.romaji;
}

function japaneseFor(item: PracticeItem) {
  return item.data.japanese;
}

function AppMark() {
  return <img src={logoAsset} alt="Katakana Gym symbol" className="h-10 w-10 shrink-0 object-contain" />;
}

function ProgressRail({ current, total }: { current: number; total: number }) {
  return (
    <div className="flex items-center gap-1.5" aria-label={`${current} of ${total} prompts complete`}>
      {Array.from({ length: total }).map((_, index) => (
        <span key={index} className={`h-1.5 flex-1 ${index < current ? "bg-[#e35d35]" : index === current ? "bg-[#20201d] dark:bg-[#f8f1e4]" : "bg-border"}`} />
      ))}
    </div>
  );
}

function Stat({ label, value, suffix, accent }: { label: string; value: string | number; suffix?: string; accent?: boolean }) {
  return (
    <div className="stat-card">
      <p className="mono-label">{label}</p>
      <p className={`mt-1 font-mono text-xl font-medium tracking-[-0.07em] ${accent ? "text-[#e35d35]" : ""}`}>
        {value}<span className="ml-1 text-xs tracking-normal text-muted-foreground">{suffix}</span>
      </p>
    </div>
  );
}

function Dashboard({
  progress,
  onStart,
  onOpenSettings,
  onOpenLibrary,
}: {
  progress: ProgressSnapshot;
  onStart: (kind: PracticeKind) => void;
  onOpenSettings: () => void;
  onOpenLibrary: () => void;
}) {
  const level = levelFromXp(progress.xp);
  const todayDone = progress.history.find((entry) => entry.date === new Date().toISOString().slice(0, 10))?.completed ?? 0;
  const sessionAccuracy = accuracy(progress);
  const avgTime = averageSeconds(progress).toFixed(1);
  const review = reviewCount(progress);
  const mastered = masteredCount(progress);
  const trend = [...progress.history.slice(-6), { date: "today", completed: todayDone || 4, correct: todayDone ? Math.max(todayDone - 1, 1) : 4 }];

  return (
    <main className="min-w-0 flex-1 p-4 pb-28 sm:p-6 lg:p-9 lg:pb-9">
      <div className="mx-auto max-w-[1240px]">
        <header className="mb-7 flex items-start justify-between gap-4 reveal-up">
          <div>
            <p className="mono-label">Tuesday · your training board</p>
            <h1 className="mt-1 text-3xl font-black tracking-[-0.06em] sm:text-4xl">Good to see you, reader.</h1>
            <p className="mt-2 max-w-lg text-sm leading-6 text-muted-foreground">No rush. One sound, one word, one small win at a time.</p>
          </div>
          <button className="quiet-button shrink-0" onClick={onOpenSettings} aria-label="Open reading preferences">
            <Settings2 className="h-4 w-4" /> <span className="hidden sm:inline">Tune</span>
          </button>
        </header>

        <section className="relative isolate overflow-hidden border border-[#20201d] bg-[#e8e1d3] p-5 shadow-[6px_7px_0_0_#20201d] dark:border-[#f8f1e4] dark:bg-[#32352f] dark:shadow-[6px_7px_0_0_#f16d45] sm:p-7 reveal-up" style={{ animationDelay: "45ms" }}>
          <div className="absolute inset-0 -z-10 bg-cover bg-right opacity-45 mix-blend-multiply dark:mix-blend-screen" style={{ backgroundImage: `url(${heroAsset})` }} />
          <div className="relative grid gap-7 lg:grid-cols-[minmax(0,1fr)_260px] lg:items-end">
            <div>
              <div className="flex flex-wrap items-center gap-3">
                <span className="stamp">Today’s mission</span>
                <span className="font-mono text-[11px] text-[#20201d]/70 dark:text-[#f8f1e4]/70">10 MIN · {Math.max(0, 10 - todayDone)} TO GO</span>
              </div>
              <h2 className="mt-6 max-w-xl text-3xl font-black leading-[1.03] tracking-[-0.065em] sm:text-5xl">Read ten things<br />without breaking stride.</h2>
              <p className="mt-4 max-w-md text-sm leading-6 text-[#20201d]/75 dark:text-[#f8f1e4]/75">Characters, familiar words, and two tiny sentences. Accuracy first; tempo comes later.</p>
              <div className="mt-6 flex flex-wrap items-center gap-3">
                <button className="ink-button" onClick={() => onStart("daily")}>
                  Start today’s reps <ArrowRight className="h-4 w-4" />
                </button>
                <button className="quiet-button border-[#20201d]/40 bg-[#fffcf5]/60 dark:border-[#f8f1e4]/30 dark:bg-[#20201d]/30" onClick={() => onStart("fearless")}>
                  <Sparkles className="h-4 w-4" /> Read without fear
                </button>
              </div>
            </div>
            <div className="border-t border-[#20201d]/20 pt-5 dark:border-[#f8f1e4]/20 lg:border-l lg:border-t-0 lg:pl-7 lg:pt-0">
              <div className="flex items-center justify-between"><p className="mono-label text-[#20201d]/70 dark:text-[#f8f1e4]/70">Mission progress</p><span className="font-mono text-sm">{todayDone}/10</span></div>
              <div className="mt-3"><ProgressRail current={Math.min(todayDone, 10)} total={10} /></div>
              <p className="mt-4 text-sm font-bold">The next rep is waiting.</p>
              <p className="mt-1 text-xs leading-5 text-[#20201d]/65 dark:text-[#f8f1e4]/65">Small sessions keep your attention on the shape in front of you.</p>
            </div>
          </div>
        </section>

        <section className="mt-10 grid gap-8 lg:grid-cols-[minmax(0,1fr)_300px]">
          <div>
            <div className="mb-4 flex items-end justify-between gap-3">
              <div><p className="mono-label">Choose a station</p><h2 className="mt-1 text-2xl font-black tracking-[-0.05em]">What feels doable now?</h2></div>
              <span className="hidden font-mono text-xs text-muted-foreground sm:inline">1–8 prompts each</span>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <button className="mode-card group" onClick={() => onStart("characters")}>
                <span className="mono-label">Station 01</span>
                <div className="mt-5 flex items-end justify-between"><div><h3 className="text-lg font-black tracking-[-0.04em]">Character shapes</h3><p className="mt-1 text-sm text-muted-foreground">Notice the landmark.</p></div><span className="text-4xl font-black text-[#e35d35]">シ</span></div>
              </button>
              <button className="mode-card group" onClick={() => onStart("words")}>
                <span className="mono-label">Station 02</span>
                <div className="mt-5 flex items-end justify-between"><div><h3 className="text-lg font-black tracking-[-0.04em]">Word reading</h3><p className="mt-1 text-sm text-muted-foreground">Type what you hear inside.</p></div><span className="text-4xl font-black text-[#e35d35]">バス</span></div>
              </button>
              <button className="mode-card group sm:col-span-2" onClick={() => onStart("sentences")}>
                <span className="mono-label">Station 03</span>
                <div className="mt-5 flex flex-wrap items-end justify-between gap-3"><div><h3 className="text-lg font-black tracking-[-0.04em]">Mixed reading</h3><p className="mt-1 text-sm text-muted-foreground">Let Hiragana and Katakana live together.</p></div><span className="jp-reading text-2xl font-black text-[#e35d35]">テレビを みます。</span></div>
              </button>
            </div>
          </div>

          <aside className="grid-rules relative overflow-hidden border border-border bg-card p-5">
            <div className="absolute right-[-20px] top-[-18px] h-20 w-20 rounded-full border-[13px] border-[#e35d35]/15" />
            <p className="mono-label">Confidence check</p>
            <h2 className="mt-2 text-2xl font-black tracking-[-0.055em]">You are building calm, not just scores.</h2>
            <p className="mt-3 text-sm leading-6 text-muted-foreground">A correct answer that felt like a guess still deserves another easy rep. Your confidence matters here.</p>
            <button className="mt-5 inline-flex items-center gap-2 text-sm font-black text-[#e35d35] hover:underline" onClick={() => onStart("review")}>
              Review uncertain items <ChevronRight className="h-4 w-4" />
            </button>
          </aside>
        </section>

        <section className="mt-10 grid gap-8 lg:grid-cols-[1.2fr_0.8fr]">
          <div className="border-t-2 border-[#20201d] pt-4 dark:border-[#f8f1e4]">
            <div className="flex items-end justify-between"><div><p className="mono-label">Your record</p><h2 className="mt-1 text-2xl font-black tracking-[-0.05em]">The rhythm is landing.</h2></div><span className="stamp">Level {level}</span></div>
            <div className="mt-6 grid grid-cols-2 gap-x-6 gap-y-5 sm:grid-cols-4">
              <Stat label="XP" value={progress.xp} suffix="TOTAL" accent />
              <Stat label="Streak" value={progress.streak} suffix="DAYS" />
              <Stat label="Accuracy" value={sessionAccuracy} suffix="%" />
              <Stat label="Read time" value={avgTime} suffix="SEC AVG" />
            </div>
            <div className="mt-8 flex h-24 items-end gap-2 border-b border-border pb-2" aria-label="Recent practice history">
              {trend.map((entry, index) => {
                const height = Math.max(20, entry.completed * 8);
                return <div className="group flex flex-1 flex-col items-center gap-2" key={`${entry.date}-${index}`}><div className={`w-full max-w-8 ${index === trend.length - 1 ? "bg-[#e35d35]" : "bg-[#20201d] dark:bg-[#f8f1e4]"} transition group-hover:-translate-y-1`} style={{ height }} /><span className="font-mono text-[9px] uppercase text-muted-foreground">{index === trend.length - 1 ? "now" : "rep"}</span></div>;
              })}
            </div>
          </div>
          <div className="relative overflow-hidden border border-border bg-card p-5">
            <img src={progressAsset} alt="Abstract progress texture" className="absolute inset-0 h-full w-full object-cover opacity-[0.12] mix-blend-multiply dark:mix-blend-screen" />
            <div className="relative"><p className="mono-label">Review queue</p><h2 className="mt-1 text-2xl font-black tracking-[-0.05em]">Keep these close.</h2><div className="mt-5 space-y-3"><WeakRow kana="シ / ツ" detail="Anchor the short strokes" score="42%" /><WeakRow kana="ソ / ン" detail="Watch where they lean" score="58%" /><WeakRow kana="コンピューター" detail="Read it in 3 chunks" score="guess" /></div><button className="mt-5 quiet-button w-full" onClick={() => onStart("review")}><RotateCcw className="h-4 w-4" /> Start {review || 3} friendly reviews</button></div>
          </div>
        </section>

        <section className="mt-10 overflow-hidden border border-border bg-card reveal-up" style={{ animationDelay: "90ms" }}><div className="grid lg:grid-cols-[0.85fr_1.15fr]"><div className="relative min-h-60 overflow-hidden border-b border-border bg-[#e5e9df] p-6 dark:bg-[#303a32] lg:border-b-0 lg:border-r lg:p-8"><img src={heroAsset} alt="Abstract Japanese editorial texture" className="absolute inset-0 h-full w-full object-cover opacity-30 mix-blend-multiply dark:mix-blend-screen" /><div className="relative"><span className="stamp">New module</span><p className="mt-5 font-mono text-[11px] uppercase tracking-[0.15em] text-muted-foreground">200 everyday passages</p><h2 className="mt-2 text-3xl font-black leading-[1.02] tracking-[-0.06em]">Daily Life<br />Japanese.</h2><p className="mt-4 max-w-xs text-sm leading-6 text-[#20201d]/70 dark:text-[#f8f1e4]/70">Read short real-life moments, then choose exactly how much help you need.</p></div></div><div className="p-6 lg:p-8"><div className="flex items-start justify-between gap-4"><div><p className="mono-label">Today’s Japanese</p><h3 className="mt-1 text-2xl font-black tracking-[-0.055em]">Three gentle reading moments.</h3></div><button className="quiet-button" onClick={onOpenLibrary}>Open library <ChevronRight className="h-4 w-4" /></button></div><div className="mt-6 grid gap-2 sm:grid-cols-3"><div className="border-l-2 border-[#e35d35] bg-muted/55 p-3"><p className="mono-label text-[#e35d35]">New</p><p className="mt-1 text-sm font-black">Waking Up</p><p className="mt-1 text-[11px] text-muted-foreground">2–4 lines · Level 1</p></div><div className="border-l-2 border-[#e35d35] bg-muted/55 p-3"><p className="mono-label text-[#e35d35]">Review</p><p className="mt-1 text-sm font-black">Going to Work</p><p className="mt-1 text-[11px] text-muted-foreground">Katakana in context</p></div><div className="border-l-2 border-[#e35d35] bg-muted/55 p-3"><p className="mono-label text-[#e35d35]">Challenge</p><p className="mt-1 text-sm font-black">At the Convenience Store</p><p className="mt-1 text-[11px] text-muted-foreground">Listen, then say it</p></div></div><p className="mt-5 text-xs leading-5 text-muted-foreground">Japanese comes first. Romaji, English, vocabulary, and speaking support reveal only when you ask.</p></div></div></section>
        <section className="mt-10 border-t border-border py-5 text-xs leading-5 text-muted-foreground">Your progress stays on this device. There is no penalty for taking your time.</section>
      </div>
    </main>
  );
}

function WeakRow({ kana, detail, score }: { kana: string; detail: string; score: string }) {
  return <div className="flex items-center justify-between gap-3 border-b border-border/70 pb-3 last:border-0 last:pb-0"><div><p className="font-bold">{kana}</p><p className="mt-0.5 text-xs text-muted-foreground">{detail}</p></div><span className="font-mono text-xs text-[#e35d35]">{score}</span></div>;
}

function PracticeView({
  kind,
  progress,
  onBack,
  onProgress,
  itemsOverride,
}: {
  kind: PracticeKind;
  progress: ProgressSnapshot;
  onBack: () => void;
  onProgress: (next: ProgressSnapshot) => void;
  itemsOverride?: PracticeItem[];
}) {
  const items = useMemo(() => itemsOverride ?? sessionFor(kind, progress), [kind, itemsOverride]);
  const [index, setIndex] = useState(0);
  const [draft, setDraft] = useState("");
  const [selected, setSelected] = useState("");
  const [result, setResult] = useState<ResultState>(null);
  const [complete, setComplete] = useState(false);
  const [sessionCorrect, setSessionCorrect] = useState(0);
  const startedAt = useRef(Date.now());
  const inputRef = useRef<HTMLInputElement>(null);
  const item = items[index];

  useEffect(() => {
    setTimeout(() => inputRef.current?.focus(), 50);
  }, [index, result]);

  useEffect(() => {
    const onKeydown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const editing = target?.tagName === "INPUT" || target?.tagName === "TEXTAREA";
      if (event.key.toLowerCase() === "r" && !editing) {
        event.preventDefault();
        playAudio();
      }
      if (event.key === " " && result) {
        event.preventDefault();
        next("sure");
      }
    };
    window.addEventListener("keydown", onKeydown);
    return () => window.removeEventListener("keydown", onKeydown);
  });

  const playAudio = () => {
    if ("speechSynthesis" in window && item) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(japaneseFor(item));
      utterance.lang = "ja-JP";
      utterance.rate = 0.78;
      window.speechSynthesis.speak(utterance);
    }
  };

  const checkAnswer = () => {
    if (!item || result) return;
    const response = item.type === "character" ? selected : draft;
    if (!response) return;
    const correct = normalize(response) === normalize(answerFor(item));
    setResult({ correct, responseMs: Date.now() - startedAt.current });
    if (correct) setSessionCorrect((value) => value + 1);
  };

  const next = (confidence: Confidence) => {
    if (!item || !result) return;
    const nextProgress = recordPracticeResult(progress, itemId(item), result.correct, result.responseMs, confidence);
    onProgress(nextProgress);
    if (index >= items.length - 1) {
      setComplete(true);
      return;
    }
    setIndex((value) => value + 1);
    setDraft("");
    setSelected("");
    setResult(null);
    startedAt.current = Date.now();
  };

  if (complete) {
    const score = Math.round((sessionCorrect / items.length) * 100);
    return <SessionComplete kind={kind} score={score} total={items.length} onBack={onBack} onReplay={() => { setIndex(0); setDraft(""); setSelected(""); setResult(null); setComplete(false); setSessionCorrect(0); startedAt.current = Date.now(); }} />;
  }

  if (!item) return null;
  const isCharacter = item.type === "character";
  const isSentence = item.type === "sentence";
  const label = kind === "fearless" ? "Read without fear" : kind === "daily" ? "Today’s mission" : kind === "review" ? "Friendly review" : isCharacter ? "Character shapes" : isSentence ? "Mixed reading" : "Word reading";

  return (
    <main className="min-w-0 flex-1 p-4 pb-28 sm:p-6 lg:p-9 lg:pb-9">
      <div className="mx-auto max-w-[980px]">
        <header className="mb-7 flex items-center justify-between gap-4"><button className="quiet-button" onClick={onBack}><ArrowLeft className="h-4 w-4" /> Dashboard</button><span className="mono-label">{label}</span><button className="quiet-button" onClick={playAudio} aria-label="Listen to Japanese pronunciation"><Volume2 className="h-4 w-4" /><span className="hidden sm:inline">Listen</span></button></header>
        <section className="reveal-up relative overflow-hidden border border-[#20201d] bg-card shadow-[6px_7px_0_0_#20201d] dark:border-[#f8f1e4] dark:shadow-[6px_7px_0_0_#f16d45]">
          <div className="grid-rules pointer-events-none absolute inset-0 opacity-80" />
          <img src={surfaceAsset} alt="" aria-hidden="true" className="pointer-events-none absolute right-0 top-0 h-44 w-44 object-cover opacity-[0.13] mix-blend-multiply dark:mix-blend-screen" />
          <div className="relative p-5 sm:p-8">
            <div className="flex items-center justify-between gap-4"><div><span className="stamp">{label}</span><p className="mt-3 font-mono text-xs text-muted-foreground">PROMPT {index + 1} / {items.length}</p></div><div className="w-28 sm:w-40"><ProgressRail current={index} total={items.length} /></div></div>

            <div className="my-12 text-center sm:my-16">
              <p className="mono-label">{isCharacter ? "Which sound fits this shape?" : kind === "fearless" ? "Say it softly once. Then type it." : "How would you read this?"}</p>
              <p className={`jp-reading mt-5 font-black leading-none tracking-[-0.07em] ${isSentence ? "jp-sentence text-4xl leading-[1.45] sm:text-6xl" : "text-7xl sm:text-9xl"}`}>{japaneseFor(item)}</p>
              {kind === "fearless" && item.type === "word" && !result && <p className="mt-5 text-sm text-muted-foreground">Don’t parse every mark. Let the word arrive in chunks.</p>}
            </div>

            {isCharacter ? (
              <div className="mx-auto grid max-w-xl grid-cols-2 gap-3">
                {item.data.options.map((option, optionIndex) => <button key={option} className={`border p-4 text-left font-mono text-lg font-medium transition active:scale-[0.98] ${selected === option ? "border-[#e35d35] bg-[#e35d35] text-[#fffaf3] shadow-[3px_3px_0_0_#20201d]" : "border-border bg-background hover:border-[#e35d35]"}`} onClick={() => setSelected(option)} disabled={!!result}><span className="mr-3 text-xs opacity-60">{String.fromCharCode(65 + optionIndex)}</span>{option}</button>)}
              </div>
            ) : (
              <div className="mx-auto max-w-xl"><label htmlFor="answer" className="sr-only">Type the romaji reading</label><input id="answer" ref={inputRef} className="w-full border-b-2 border-[#20201d] bg-transparent px-1 py-4 text-center font-mono text-2xl outline-none placeholder:text-muted-foreground/60 focus:border-[#e35d35] dark:border-[#f8f1e4]" placeholder="type romaji" value={draft} onChange={(event) => setDraft(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter") checkAnswer(); }} disabled={!!result} autoComplete="off" autoCapitalize="none" spellCheck="false" /> <div className="mt-3 flex justify-between font-mono text-[10px] uppercase tracking-[0.1em] text-muted-foreground"><span>Romaji is enough</span><span>R = replay audio</span></div></div>
            )}

            {!result ? <div className="mt-9 flex flex-col items-center gap-3"><button className="ink-button min-w-44" onClick={checkAnswer} disabled={isCharacter ? !selected : !draft.trim()}>Check reading <ArrowRight className="h-4 w-4" /></button><p className="text-xs text-muted-foreground"><Keyboard className="mr-1 inline h-3 w-3" /> Press Enter to check</p></div> : <Feedback item={item} result={result} onAudio={playAudio} onConfidence={next} />}
          </div>
        </section>
        <p className="mt-6 text-center text-xs leading-5 text-muted-foreground">There are no penalty points here. A miss is simply a signpost for what to see again.</p>
      </div>
    </main>
  );
}

function Feedback({ item, result, onAudio, onConfidence }: { item: PracticeItem; result: NonNullable<ResultState>; onAudio: () => void; onConfidence: (value: Confidence) => void }) {
  const chunks = item.type === "word" ? item.data.chunks : undefined;
  const message = result.correct ? (item.type === "word" ? "Nice — you read the whole word." : "Nice work. That reading held together.") : (item.type === "character" ? "Almost. The shape has a clear landmark once you spot it." : "Almost. You recognized more of it than it felt like.");
  const explanation = item.type === "character" ? item.data.hint : chunks ? `Try the rhythm: ${chunks.join(" + ")}` : "Read it as one message, not as a row of separate symbols.";
  const detail = item.type === "character" ? undefined : item.data;
  return <div className="mx-auto mt-9 max-w-xl border-t-2 border-[#e35d35] bg-[#f5ede0]/85 p-5 dark:bg-[#3a332a]/80 stamp-pulse"><div className="flex items-start justify-between gap-3"><div><span className="mono-label text-[#e35d35]">{result.correct ? "Reading landed" : "A useful rep"}</span><h3 className="mt-1 text-xl font-black tracking-[-0.04em]">{message}</h3></div><button onClick={onAudio} className="quiet-button h-10 w-10 p-0" aria-label="Listen to the answer"><Headphones className="h-4 w-4" /></button></div><p className="mt-3 text-sm leading-6 text-muted-foreground">{explanation}</p>{detail && <div className="mt-4 grid grid-cols-[1fr_auto] gap-3 border-y border-[#20201d]/10 py-3 dark:border-[#f8f1e4]/15"><div><p className="font-mono text-lg font-medium">{detail.romaji}</p><p className="text-sm text-muted-foreground">{detail.meaning}</p></div>{chunks && <div className="text-right"><p className="mono-label">chunks</p><p className="mt-1 font-mono text-xs text-[#e35d35]">{chunks.join(" · ")}</p></div>}</div>}<div className="mt-5"><p className="mono-label">How confident did that feel?</p><div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">{confidenceOptions.map((option) => <button key={option.value} className="border border-[#20201d]/15 bg-card p-2 text-left transition hover:-translate-y-0.5 hover:border-[#e35d35] active:scale-[0.98] dark:border-[#f8f1e4]/15" onClick={() => onConfidence(option.value)}><span className="block text-xs font-black">{option.label}</span><span className="mt-1 block text-[10px] leading-4 text-muted-foreground">{option.detail}</span></button>)}</div></div></div>;
}

function SessionComplete({ kind, score, total, onBack, onReplay }: { kind: PracticeKind; score: number; total: number; onBack: () => void; onReplay: () => void }) {
  const heading = score >= 85 ? "That was a calm, clear set." : "You showed up for the hard shapes.";
  return <main className="min-w-0 flex-1 p-4 pb-28 sm:p-6 lg:p-9 lg:pb-9"><div className="mx-auto max-w-[760px]"><button className="quiet-button" onClick={onBack}><ArrowLeft className="h-4 w-4" /> Dashboard</button><section className="grid-rules reveal-up mt-7 overflow-hidden border border-[#20201d] bg-card p-7 text-center shadow-[6px_7px_0_0_#e35d35] dark:border-[#f8f1e4] sm:p-12"><span className="stamp">Set complete</span><div className="mx-auto mt-7 flex h-20 w-20 items-center justify-center rounded-full border-[10px] border-[#e35d35] bg-[#f5f0e6] dark:bg-[#20201d]"><Trophy className="h-8 w-8 text-[#e35d35]" /></div><h1 className="mt-7 text-3xl font-black tracking-[-0.06em] sm:text-5xl">{heading}</h1><p className="mx-auto mt-4 max-w-md text-sm leading-6 text-muted-foreground">You just completed {total} low-pressure reading reps. The next session will bring uncertain items back at a kinder pace.</p><div className="mx-auto mt-8 grid max-w-md grid-cols-3 gap-3 border-y border-border py-5"><div><p className="mono-label">Accuracy</p><p className="mt-1 font-mono text-xl text-[#e35d35]">{score}%</p></div><div><p className="mono-label">Reps</p><p className="mt-1 font-mono text-xl">{total}</p></div><div><p className="mono-label">Mode</p><p className="mt-1 font-mono text-xl">{kind === "daily" ? "DAY" : "SET"}</p></div></div><div className="mt-8 flex flex-wrap justify-center gap-3"><button className="ink-button" onClick={onBack}>Save & return <ArrowRight className="h-4 w-4" /></button><button className="quiet-button" onClick={onReplay}><RotateCcw className="h-4 w-4" /> Same set again</button></div></section></div></main>;
}

function SideRail({ active, onNavigate, onSettings, mobileOpen, onClose }: { active: string; onNavigate: (destination: string) => void; onSettings: () => void; mobileOpen: boolean; onClose: () => void }) {
  return <aside className={`${mobileOpen ? "translate-x-0" : "-translate-x-full"} fixed inset-y-0 left-0 z-40 flex w-[270px] flex-col border-r border-border bg-card p-5 shadow-2xl transition-transform duration-200 lg:sticky lg:top-0 lg:h-screen lg:w-[242px] lg:translate-x-0 lg:shadow-none`}><div className="flex items-center justify-between"><div className="flex items-center gap-3"><AppMark /><div><p className="text-[15px] font-black leading-none tracking-[-0.08em]">KATAKANA</p><p className="mt-1 font-mono text-[10px] font-medium tracking-[0.18em] text-[#e35d35]">GYM</p></div></div><button className="quiet-button h-9 w-9 p-0 lg:hidden" onClick={onClose} aria-label="Close navigation"><X className="h-4 w-4" /></button></div><div className="mt-9"><p className="mono-label px-3">Training board</p><nav className="mt-3 space-y-1">{navigation.map((item) => { const Icon = item.icon; const selected = (active === "dashboard" && item.id === "today") || (active === "practice" && item.id === "practice") || (active === "library" && item.id === "daily-life") || (active === "practice" && item.id === "review"); return <button key={item.id} className={`flex w-full items-center gap-3 border-l-2 px-3 py-3 text-left text-sm font-bold transition ${selected ? "border-[#e35d35] bg-[#f7eee5] text-[#20201d] dark:bg-[#3a332a] dark:text-[#f8f1e4]" : "border-transparent hover:border-[#e35d35]/40 hover:bg-muted"}`} onClick={() => { onNavigate(item.id); onClose(); }}><Icon className="h-4 w-4" />{item.label}{item.id === "review" && <span className="ml-auto rounded-full bg-[#e35d35] px-1.5 py-0.5 font-mono text-[9px] text-white">3</span>}</button>; })}</nav></div><div className="mt-auto border-t border-border pt-5"><button className="flex w-full items-center gap-3 px-3 py-3 text-left text-sm font-bold text-muted-foreground transition hover:text-[#e35d35]" onClick={onSettings}><Settings2 className="h-4 w-4" /> Reading preferences</button><p className="mt-4 px-3 font-mono text-[9px] uppercase leading-4 tracking-[0.12em] text-muted-foreground">Slow is still forward.<br />Local-first learning.</p></div></aside>;
}

function SettingsPanel({ progress, onUpdate, onClose }: { progress: ProgressSnapshot; onUpdate: (next: ProgressSnapshot) => void; onClose: () => void }) {
  const toggle = (key: "darkMode" | "largeText" | "reducedMotion") => onUpdate(updatePreferences(progress, { [key]: !progress.preferences[key] }));
  return <div className="fixed inset-0 z-50 flex justify-end bg-[#20201d]/25 backdrop-blur-[1px]" role="dialog" aria-modal="true" aria-label="Reading preferences"><section className="h-full w-full max-w-md border-l border-border bg-card p-6 shadow-2xl reveal-up"><div className="flex items-center justify-between"><div><p className="mono-label">Comfort controls</p><h2 className="mt-1 text-2xl font-black tracking-[-0.05em]">Tune your reading space.</h2></div><button className="quiet-button h-10 w-10 p-0" onClick={onClose} aria-label="Close preferences"><X className="h-4 w-4" /></button></div><p className="mt-4 text-sm leading-6 text-muted-foreground">Choose what helps Katakana feel roomy and manageable. These settings stay on this device.</p><div className="mt-8 space-y-3"><ToggleRow icon={Moon} label="Dark reading surface" detail="Lower glare in evening sessions" checked={progress.preferences.darkMode} onClick={() => toggle("darkMode")} /><ToggleRow icon={Sparkles} label="Large Japanese text" detail="Give each shape more room" checked={progress.preferences.largeText} onClick={() => toggle("largeText")} /><ToggleRow icon={Zap} label="Reduce animation" detail="Keep feedback immediate and still" checked={progress.preferences.reducedMotion} onClick={() => toggle("reducedMotion")} /></div><div className="mt-10 border-t border-border pt-5"><p className="mono-label">Keyboard shortcuts</p><div className="mt-3 space-y-2 text-sm"><Shortcut keys="Enter" label="Check your reading" /><Shortcut keys="Space" label="Move to the next rep" /><Shortcut keys="R" label="Replay pronunciation" /></div></div></section></div>;
}

function ToggleRow({ icon: Icon, label, detail, checked, onClick }: { icon: typeof Moon; label: string; detail: string; checked: boolean; onClick: () => void }) { return <button className="flex w-full items-center gap-4 border border-border p-4 text-left transition hover:border-[#e35d35]" onClick={onClick}><span className="flex h-9 w-9 items-center justify-center bg-muted"><Icon className="h-4 w-4" /></span><span className="min-w-0 flex-1"><span className="block text-sm font-black">{label}</span><span className="mt-0.5 block text-xs text-muted-foreground">{detail}</span></span><span className={`relative h-6 w-11 rounded-full transition ${checked ? "bg-[#e35d35]" : "bg-border"}`}><span className={`absolute top-1 h-4 w-4 rounded-full bg-white transition ${checked ? "left-6" : "left-1"}`} /></span></button>; }
function Shortcut({ keys, label }: { keys: string; label: string }) { return <div className="flex items-center justify-between gap-3"><span className="text-muted-foreground">{label}</span><kbd className="border border-border bg-muted px-2 py-1 font-mono text-[10px]">{keys}</kbd></div>; }

export default function Home() {
  const [progress, setProgress] = useState<ProgressSnapshot>(() => loadProgress());
  const [view, setView] = useState<"dashboard" | "practice" | "library" | "reader">(() => {
    const requested = new URLSearchParams(window.location.search).get("view");
    return requested === "practice" || requested === "library" || requested === "reader" ? requested : "dashboard";
  });
  const [kind, setKind] = useState<PracticeKind>(() => {
    const requested = new URLSearchParams(window.location.search).get("kind");
    return requested === "characters" || requested === "words" || requested === "fearless" || requested === "sentences" || requested === "review" ? requested : "daily";
  });
  const [selectedPassage, setSelectedPassage] = useState<DailyPassage | null>(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get("view") === "reader" ? dailyPassages.find((passage) => passage.id === params.get("passage")) ?? dailyPassages[0] : null;
  });
  const [wordDrill, setWordDrill] = useState<Word[] | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  useEffect(() => { saveProgress(progress); }, [progress]);
  useEffect(() => { document.documentElement.classList.toggle("dark", progress.preferences.darkMode); document.documentElement.classList.toggle("large-reading", progress.preferences.largeText); document.documentElement.classList.toggle("reduced-motion", progress.preferences.reducedMotion); document.documentElement.style.scrollBehavior = progress.preferences.reducedMotion ? "auto" : "smooth"; }, [progress.preferences]);

  const start = (newKind: PracticeKind) => { setWordDrill(null); setKind(newKind); setView("practice"); window.scrollTo(0, 0); };
  const openPassage = (passage: DailyPassage) => { setSelectedPassage(passage); setView("reader"); window.scrollTo(0, 0); };
  const drillWords = (items: Word[]) => { if (!items.length) return; setWordDrill(items); setKind("words"); setView("practice"); window.scrollTo(0, 0); };
  const navigate = (destination: string) => { if (destination === "today") { setView("dashboard"); return; } if (destination === "daily-life") { setView("library"); return; } if (destination === "review") { start("review"); return; } if (destination === "practice") { start("daily"); return; } if (destination === "progress") { setView("dashboard"); setTimeout(() => document.querySelector("[aria-label='Recent practice history']")?.scrollIntoView({ behavior: "smooth", block: "center" }), 0); } };

  return <div className="paper-grain min-h-screen bg-background"><SideRail active={view} onNavigate={navigate} onSettings={() => setSettingsOpen(true)} mobileOpen={mobileNavOpen} onClose={() => setMobileNavOpen(false)} />{mobileNavOpen && <button aria-label="Close navigation overlay" className="fixed inset-0 z-30 bg-[#20201d]/20 lg:hidden" onClick={() => setMobileNavOpen(false)} />}<div className="min-h-screen lg:pl-[242px]"><header className="sticky top-0 z-20 flex items-center justify-between border-b border-border bg-background/90 px-4 py-3 backdrop-blur lg:hidden"><button className="quiet-button h-10 w-10 p-0" onClick={() => setMobileNavOpen(true)} aria-label="Open navigation"><Menu className="h-4 w-4" /></button><div className="flex items-center gap-2"><AppMark /><span className="font-mono text-[10px] font-medium tracking-[0.18em]">KATAKANA GYM</span></div><button className="quiet-button h-10 w-10 p-0" onClick={() => setSettingsOpen(true)} aria-label="Open settings"><Settings2 className="h-4 w-4" /></button></header>{view === "dashboard" && <Dashboard progress={progress} onStart={start} onOpenSettings={() => setSettingsOpen(true)} onOpenLibrary={() => setView("library")} />}{view === "practice" && <PracticeView kind={kind} progress={progress} onBack={() => { setWordDrill(null); setView("dashboard"); }} onProgress={setProgress} itemsOverride={wordDrill?.map(wordItem)} />}{view === "library" && <DailyLifeLibrary progress={progress} onProgress={setProgress} onOpenPassage={openPassage} onBack={() => setView("dashboard")} />}{view === "reader" && selectedPassage && <PassageReader passage={selectedPassage} progress={progress} onProgress={setProgress} onBack={() => setView("library")} onPracticeKatakana={drillWords} />}</div>{settingsOpen && <SettingsPanel progress={progress} onUpdate={setProgress} onClose={() => setSettingsOpen(false)} />}</div>;
}
