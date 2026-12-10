import { Fragment } from 'react';
import { motion } from 'framer-motion';

export function ConfusionMatrix({
  title,
  accent,
  matrix,
  labels,
}: {
  title: string;
  accent: string;
  matrix: [[number, number], [number, number]];
  labels: [string, string];
}) {
  const total = matrix.flat().reduce((a, b) => a + b, 0) || 1;
  const max = Math.max(...matrix.flat());

  const cells = [
    { r: 0, c: 0, label: `True ${labels[0]}` },
    { r: 0, c: 1, label: `False ${labels[1]}` },
    { r: 1, c: 0, label: `False ${labels[0]}` },
    { r: 1, c: 1, label: `True ${labels[1]}` },
  ];

  return (
    <div className="flex-1 rounded-2xl border border-zinc-800 bg-zinc-900/60 p-5">
      <h3 className="mb-4 font-mono text-xs uppercase tracking-wider text-zinc-400">{title}</h3>
      <div className="grid grid-cols-[auto_1fr_1fr] gap-1 text-center">
        <div />
        <div className="font-mono text-[10px] uppercase text-zinc-500">pred {labels[0]}</div>
        <div className="font-mono text-[10px] uppercase text-zinc-500">pred {labels[1]}</div>
        {[0, 1].map((r) => (
          <Fragment key={`row-${r}`}>
            <div
              key={`row-label-${r}`}
              className="flex items-center justify-end pr-2 font-mono text-[10px] uppercase text-zinc-500"
            >
              actual {labels[r]}
            </div>
            {[0, 1].map((c) => {
              const value = matrix[r][c];
              const cell = cells.find((cc) => cc.r === r && cc.c === c)!;
              const intensity = value / max;
              return (
                <motion.div
                  key={`${r}-${c}`}
                  initial={{ opacity: 0, scale: 0.85 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: (r * 2 + c) * 0.08 }}
                  className="flex flex-col items-center justify-center rounded-lg py-3"
                  style={{ backgroundColor: `${accent}${Math.round(intensity * 60 + 10)
                    .toString(16)
                    .padStart(2, '0')}` }}
                  title={cell.label}
                >
                  <span className="font-mono text-lg font-semibold text-zinc-100">{value}</span>
                  <span className="text-[9px] text-zinc-400">{((value / total) * 100).toFixed(0)}%</span>
                </motion.div>
              );
            })}
          </Fragment>
        ))}
      </div>
    </div>
  );
}
