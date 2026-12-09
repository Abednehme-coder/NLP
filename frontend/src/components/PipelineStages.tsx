import { motion } from 'framer-motion';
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

export function PipelineStages({ stages }: { stages: PipelineStagesType }) {
  return (
    <div className="flex flex-col gap-3">
      {STAGES.map((stage, i) => (
        <motion.div
          key={stage.key}
          initial={{ opacity: 0, x: -24 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: i * 0.12, duration: 0.4, ease: 'easeOut' }}
          className="rounded-xl border border-zinc-700/60 bg-zinc-900/60 p-4 backdrop-blur-sm"
        >
          <div className="flex items-center gap-2 text-xs uppercase tracking-wider text-zinc-400">
            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-emerald-500/20 text-emerald-400">
              {i + 1}
            </span>
            {stage.label}
          </div>
          <p className="mt-2 break-words font-mono text-sm text-zinc-100">
            {stage.render(stages[stage.key]) || <span className="text-zinc-500">(empty)</span>}
          </p>
        </motion.div>
      ))}
    </div>
  );
}
