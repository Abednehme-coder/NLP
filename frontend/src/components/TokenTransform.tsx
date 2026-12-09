import { motion } from 'framer-motion';

interface WordState {
  word: string;
  kept: boolean;
  lemma?: string;
}

function buildWordStates(
  tokensAll: string[],
  stopwordsRemoved: string[],
  lemmatized?: string[]
): WordState[] {
  const states: WordState[] = [];
  let swIdx = 0;
  for (const w of tokensAll) {
    if (swIdx < stopwordsRemoved.length && stopwordsRemoved[swIdx] === w) {
      const lemma = lemmatized?.[swIdx];
      states.push({ word: w, kept: true, lemma: lemma && lemma !== w ? lemma : undefined });
      swIdx++;
    } else {
      states.push({ word: w, kept: false });
    }
  }
  return states;
}

export function TokenTransform({
  tokens,
  stopwordsRemoved,
  lemmatized,
}: {
  tokens?: string[];
  stopwordsRemoved?: string[];
  lemmatized?: string[];
}) {
  if (!tokens) {
    return (
      <motion.p
        animate={{ opacity: [0.3, 1, 0.3] }}
        transition={{ repeat: Infinity, duration: 1 }}
        className="font-mono text-sm text-zinc-600"
      >
        ···
      </motion.p>
    );
  }

  const haveFiltered = stopwordsRemoved !== undefined;
  const states: WordState[] = haveFiltered
    ? buildWordStates(tokens, stopwordsRemoved!, lemmatized)
    : tokens.map((word) => ({ word, kept: true }));

  return (
    <div className="flex flex-wrap items-end gap-2">
      {states.map((s, i) => (
        <motion.div
          key={`${s.word}-${i}`}
          layout
          initial={{ opacity: 0, y: -6 }}
          animate={
            haveFiltered && !s.kept
              ? { opacity: 0.35, scale: 0.9, y: 0 }
              : { opacity: 1, scale: 1, y: 0 }
          }
          transition={{ duration: 0.35, delay: i * 0.02 }}
          className="flex flex-col items-center"
        >
          <span
            className={`rounded-md border px-2 py-1 font-mono text-xs ${
              haveFiltered && !s.kept
                ? 'border-zinc-800 text-zinc-500 line-through decoration-rose-500/70'
                : 'border-emerald-700/50 bg-emerald-500/10 text-emerald-300'
            }`}
          >
            {s.word}
          </span>
          {s.lemma && (
            <motion.span
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.15 + i * 0.02 }}
              className="mt-1 font-mono text-[10px] text-indigo-300"
            >
              ↳ {s.lemma}
            </motion.span>
          )}
        </motion.div>
      ))}
    </div>
  );
}
