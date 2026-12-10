import { motion } from 'framer-motion';

interface SpecStep {
  label: string;
  detail: string;
}

function NodeGraph({ accent, steps }: { accent: string; steps: SpecStep[] }) {
  return (
    <div className="flex flex-col items-stretch">
      {steps.map((step, i) => (
        <div key={step.label} className="flex flex-col items-center">
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: i * 0.08 }}
            className="w-full rounded-lg border px-3 py-2"
            style={{ borderColor: `${accent}55`, backgroundColor: `${accent}14` }}
          >
            <p className="text-xs font-semibold" style={{ color: accent }}>
              {step.label}
            </p>
            <p className="mt-0.5 break-words font-mono text-[10px] leading-snug text-zinc-400">
              {step.detail}
            </p>
          </motion.div>
          {i < steps.length - 1 && (
            <motion.svg
              width="16"
              height="18"
              viewBox="0 0 16 18"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: i * 0.08 + 0.1 }}
            >
              <line x1="8" y1="0" x2="8" y2="12" stroke={accent} strokeWidth="1.5" strokeOpacity={0.6} />
              <path d="M3 10 L8 17 L13 10" fill="none" stroke={accent} strokeWidth="1.5" strokeOpacity={0.6} />
            </motion.svg>
          )}
        </div>
      ))}
    </div>
  );
}

export function ModelSpec({
  title,
  accent,
  steps,
  bare = false,
}: {
  title: string;
  accent: string;
  steps: SpecStep[];
  bare?: boolean;
}) {
  const content = (
    <>
      <h3 className="mb-4 font-mono text-xs uppercase tracking-wider text-zinc-400">{title}</h3>
      <NodeGraph accent={accent} steps={steps} />
    </>
  );

  if (bare) return content;

  return <div className="flex-1 rounded-2xl border border-zinc-800 bg-zinc-900/60 p-5">{content}</div>;
}
