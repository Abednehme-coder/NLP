import { AnimatePresence, motion } from 'framer-motion';
import { TokenTransform } from '@/components/TokenTransform';
import type { PipelineStages as PipelineStagesType } from '@/lib/types';

interface TextStageDef {
  key: 'raw' | 'lowercased' | 'punctuation_stripped';
  label: string;
}

const TEXT_STAGES: TextStageDef[] = [
  { key: 'raw', label: 'Raw text' },
  { key: 'lowercased', label: 'Lowercased' },
  { key: 'punctuation_stripped', label: 'Punctuation stripped' },
];

function StageShell({
  index,
  label,
  arrived,
  isActive,
  children,
}: {
  index: number;
  label: string;
  arrived: boolean;
  isActive: boolean;
  children: React.ReactNode;
}) {
  return (
    <div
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
            <motion.span animate={{ opacity: [0.3, 1, 0.3] }} transition={{ repeat: Infinity, duration: 1 }}>
              {index}
            </motion.span>
          ) : (
            index
          )}
        </span>
        {label}
        {isActive && <span className="font-mono text-[10px] text-emerald-500">processing…</span>}
      </div>
      <div className="mt-2">{children}</div>
    </div>
  );
}

export function PipelineStages({ stages }: { stages: Partial<PipelineStagesType> }) {
  const firstTextPendingIndex = TEXT_STAGES.findIndex((s) => stages[s.key] === undefined);

  const tokenStageArrived = stages.lemmatized !== undefined;
  const tokenStageActive = !tokenStageArrived && firstTextPendingIndex === -1;

  return (
    <div className="flex flex-col gap-3">
      {TEXT_STAGES.map((stage, i) => {
        const value = stages[stage.key];
        const arrived = value !== undefined;
        const isActive = !arrived && i === firstTextPendingIndex;

        return (
          <StageShell key={stage.key} index={i + 1} label={stage.label} arrived={arrived} isActive={isActive}>
            <AnimatePresence mode="wait">
              {arrived ? (
                <motion.p
                  key="content"
                  initial={{ opacity: 0, x: -16 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.35, ease: 'easeOut' }}
                  className="break-words font-mono text-sm text-zinc-100"
                >
                  {value || <span className="text-zinc-500">(empty)</span>}
                </motion.p>
              ) : (
                <motion.p key="placeholder" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="font-mono text-sm text-zinc-600">
                  {isActive ? '···' : ''}
                </motion.p>
              )}
            </AnimatePresence>
          </StageShell>
        );
      })}

      <StageShell
        index={4}
        label="Tokenize · remove stopwords · lemmatize"
        arrived={tokenStageArrived}
        isActive={tokenStageActive}
      >
        <TokenTransform
          tokens={stages.tokens}
          stopwordsRemoved={stages.stopwords_removed}
          lemmatized={stages.lemmatized}
        />
      </StageShell>
    </div>
  );
}
