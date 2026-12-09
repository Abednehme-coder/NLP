import { motion } from 'framer-motion';
import SplitFlapText from '@/components/SplitFlapText';
import type { ModelPrediction } from '@/lib/types';

export function ModelResultCard({
  title,
  subtitle,
  prediction,
}: {
  title: string;
  subtitle: string;
  prediction?: ModelPrediction;
}) {
  const isPositive = prediction?.label === 'positive';

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="flex flex-col gap-4 rounded-2xl border border-zinc-700/60 bg-zinc-900/70 p-6"
    >
      <div>
        <h3 className="font-mono text-sm uppercase tracking-wider text-zinc-400">{title}</h3>
        <p className="text-xs text-zinc-500">{subtitle}</p>
      </div>

      {prediction ? (
        <>
          <div>
            <SplitFlapText
              text={prediction.label.toUpperCase()}
              padTo={prediction.label.length}
              flipDuration={0.12}
              stagger={0.02}
              flipsPerChar={3}
              loop={false}
              intro
              fontSize={28}
              tileColor={isPositive ? '#064e3b' : '#4c0519'}
              textColor={isPositive ? '#6ee7b7' : '#fda4af'}
            />
          </div>

          <div className="flex items-center gap-3">
            <div className="h-2 flex-1 overflow-hidden rounded-full bg-zinc-800">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${prediction.confidence * 100}%` }}
                transition={{ duration: 0.6, ease: 'easeOut' }}
                className={isPositive ? 'h-full bg-emerald-500' : 'h-full bg-rose-500'}
              />
            </div>
            <span className="font-mono text-sm text-zinc-300">
              {(prediction.confidence * 100).toFixed(1)}%
            </span>
          </div>
        </>
      ) : (
        <div className="flex h-20 items-center gap-2 font-mono text-xs text-zinc-500">
          <motion.span
            animate={{ opacity: [0.3, 1, 0.3] }}
            transition={{ repeat: Infinity, duration: 1 }}
          >
            waiting for model…
          </motion.span>
        </div>
      )}
    </motion.div>
  );
}
