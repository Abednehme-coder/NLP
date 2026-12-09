import { AnimatePresence, motion } from 'framer-motion';
import type { PipelineStages as PipelineStagesType } from '@/lib/types';

interface StageDef {
  key: keyof PipelineStagesType;
  label: string;
  render: (value: PipelineStagesType[keyof PipelineStagesType]) => string;
}

const STAGES: StageDef[] = [
  { key: 'raw', label: 'Raw text', render: (v) => v as string },
  { key: 'lowercased', label: 'Lowercased', render: (v) => v as string },
  { key: 'punctuation_stripped', label: 'Punctuation stripped', render: (v) => v as string },
  { key: 'tokens', label: 'Tokenized', render: (v) => (v as string[]).join(' · ') },
  { key: 'stopwords_removed', label: 'Stopwords removed', render: (v) => (v as string[]).join(' · ') },
  { key: 'lemmatized', label: 'Lemmatized', render: (v) => (v as string[]).join(' · ') },
];

export function PipelineStages({
  stages,
}: {
  stages: Partial<PipelineStagesType>;
}) {
  const firstPendingIndex = STAGES.findIndex((s) => stages[s.key] === undefined);

  return (
    <div className="flex flex-col gap-3">
      {STAGES.map((stage, i) => {
        const value = stages[stage.key];
        const arrived = value !== undefined;
        const isActive = !arrived && i === firstPendingIndex;

        return (
          <div
            key={stage.key}
            className={`rounded-xl border p-4 backdrop-blur-sm transition-colors ${
              arrived
                ? 'border-zinc-700/60 bg-zinc-900/60'
                : isActive
                  ? 'border-emerald-500/50 bg-zinc-900/40'
                  : 'border-zinc-800/40 bg-zinc-900/20'
            }`}
          >
            <div className="flex items-center gap-2 text-xs uppercase tracking-wider text-zinc-400">
              <span
                className={`flex h-5 w-5 items-center justify-center rounded-full text-[10px] ${
                  arrived
                    ? 'bg-emerald-500/20 text-emerald-400'
                    : isActive
                      ? 'bg-emerald-500/10 text-emerald-500'
                      : 'bg-zinc-800 text-zinc-600'
                }`}
              >
                {isActive ? (
                  <motion.span
                    animate={{ opacity: [0.3, 1, 0.3] }}
                    transition={{ repeat: Infinity, duration: 1 }}
                  >
                    {i + 1}
                  </motion.span>
                ) : (
                  i + 1
                )}
              </span>
              {stage.label}
              {isActive && (
                <span className="font-mono text-[10px] text-emerald-500">processing…</span>
              )}
            </div>

            <AnimatePresence mode="wait">
              {arrived ? (
                <motion.p
                  key="content"
                  initial={{ opacity: 0, x: -16 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.35, ease: 'easeOut' }}
                  className="mt-2 break-words font-mono text-sm text-zinc-100"
                >
                  {stage.render(value) || <span className="text-zinc-500">(empty)</span>}
                </motion.p>
              ) : (
                <motion.p
                  key="placeholder"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="mt-2 font-mono text-sm text-zinc-600"
                >
                  {isActive ? '···' : ''}
                </motion.p>
              )}
            </AnimatePresence>
          </div>
        );
      })}
    </div>
  );
}
