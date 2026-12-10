import { ArrowDown } from 'lucide-react';
import type { ModelPrediction, Predictions, TfidfTerm } from '@/lib/types';

const LABELS = ['negative', 'positive'] as const;
const LAYERS = [
  { x: 8, positions: [20, 40, 60, 80], label: '150 inputs' },
  { x: 36, positions: [10, 30, 50, 70, 90], label: '128 ReLU' },
  { x: 64, positions: [20, 40, 60, 80], label: '64 ReLU' },
  { x: 92, positions: [50], label: '1 sigmoid' },
];
const EMBEDDING_PATTERNS = [
  [15, 70, 30, 80, 45, 20, 60, 40],
  [80, 30, 60, 20, 55, 80, 30, 65],
  [40, 80, 15, 55, 20, 35, 85, 25],
];

function FlowArrow() {
  return <ArrowDown aria-hidden="true" className="mx-auto my-3 size-4 text-zinc-500" />;
}

function VectorStrip({ pattern }: { pattern: number[] }) {
  return (
    <div aria-hidden="true" className="grid min-w-0 flex-1 grid-cols-8 gap-0.5">
      {pattern.map((intensity, index) => (
        <span key={index} className="h-4 rounded-xs bg-indigo-400" style={{ opacity: intensity / 100 }} />
      ))}
    </div>
  );
}

function NeuralLayers() {
  return (
    <div role="img" aria-label="Fully connected network with 150 inputs, 128 ReLU units, 64 ReLU units and one sigmoid output">
      <div aria-hidden="true" className="relative aspect-[3/1]">
        {LAYERS.slice(0, -1).map((layer, index) => {
          const next = LAYERS[index + 1];
          return layer.positions.flatMap((y) => next.positions.map((endY) => {
            const dx = next.x - layer.x;
            const dy = (endY - y) / 3;
            return (
              <span
                key={`${layer.x}-${y}-${endY}`}
                className="absolute h-px origin-left bg-indigo-400/30"
                style={{
                  left: `${layer.x}%`,
                  top: `${y}%`,
                  width: `${Math.hypot(dx, dy)}%`,
                  transform: `rotate(${Math.atan2(dy, dx)}rad)`,
                }}
              />
            );
          }));
        })}
        {LAYERS.flatMap(({ x, positions }) => positions.map((y) => (
          <span
            key={`${x}-${y}`}
            className="absolute size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border border-indigo-300 bg-indigo-800"
            style={{ left: `${x}%`, top: `${y}%` }}
          />
        )))}
      </div>
      <div aria-hidden="true" className="flex justify-between gap-1 font-mono text-[10px] text-indigo-200">
        {LAYERS.map(({ label }) => <span key={label}>{label}</span>)}
      </div>
    </div>
  );
}

function ProbabilityBars({ prediction }: { prediction?: ModelPrediction }) {
  if (!prediction) {
    return <p className="text-xs text-zinc-400">Waiting for prediction…</p>;
  }

  return (
    <div className="space-y-2">
      {LABELS.map((label) => {
        const selected = label === prediction.label;
        const percent = (selected ? prediction.confidence : 1 - prediction.confidence) * 100;
        return (
          <div key={label}>
            <div className="mb-1 flex justify-between gap-2 text-xs">
              <span className={selected ? 'font-semibold text-zinc-100' : 'text-zinc-400'}>
                {label}{selected && ' · predicted'}
              </span>
              <span className="font-mono text-zinc-200">{percent.toFixed(1)}%</span>
            </div>
            <div aria-hidden="true" className="h-2 overflow-hidden rounded-full bg-zinc-800">
              <div className={`h-full rounded-full ${selected ? 'bg-emerald-400' : 'bg-zinc-500'}`} style={{ width: `${percent}%` }} />
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function ModelFlow({ tokens, terms, knownTokens, predictions }: {
  tokens: string[];
  terms?: TfidfTerm[];
  knownTokens?: string[];
  predictions: Partial<Predictions>;
}) {
  return (
    <figure className="rounded-2xl border border-zinc-700/60 bg-zinc-950 p-4 sm:p-6">
      <figcaption className="font-heading text-lg font-semibold text-zinc-100">
        From tokens to sentiment
      </figcaption>
      <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
        <span className="text-xs text-zinc-400">Cleaned tokens</span>
        {tokens.slice(0, 8).map((token, index) => (
          <span key={index} className="max-w-full rounded bg-zinc-800 px-2 py-1 font-mono text-xs break-all text-zinc-200">{token}</span>
        ))}
        {tokens.length > 8 && <span className="text-xs text-zinc-400">+{tokens.length - 8} more</span>}
        {tokens.length === 0 && <span className="text-xs text-zinc-400">None</span>}
      </div>
      <FlowArrow />
      <div className="grid gap-6 sm:grid-cols-2">
        <section className="min-w-0 rounded-xl border border-emerald-500/25 bg-zinc-900 p-4">
          <h3 className="mb-4 text-sm font-semibold text-emerald-300">TF-IDF + Naive Bayes</h3>
          <p className="mb-2 text-xs font-medium text-zinc-200">Words and pairs → sparse vector</p>
          {!terms && <p className="text-xs text-zinc-400">Waiting for TF-IDF weights…</p>}
          {terms?.length === 0 && <p className="text-xs text-zinc-400">Zero vector · no matching features</p>}
          {terms && terms.length > 0 && (
            <ul aria-label="Largest TF-IDF weights for this review" className="space-y-2">
              {terms.slice(0, 5).map(({ term, weight }) => (
                <li key={term} className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] items-center gap-2 font-mono text-xs">
                  <span className="break-words text-zinc-200">{term}</span>
                  <div aria-hidden="true" className="h-2 rounded-full bg-zinc-800">
                    <div className="h-full rounded-full bg-emerald-400" style={{ width: `${weight * 100}%` }} />
                  </div>
                  <span className="text-zinc-300">{weight.toFixed(4)}</span>
                </li>
              ))}
            </ul>
          )}
          <FlowArrow />
          <p className="mb-2 text-xs font-medium text-zinc-200">Score each class</p>
          <div className="grid grid-cols-2 gap-2">
            {LABELS.map((label) => (
              <div key={label} className="border-l-2 border-emerald-400/60 pl-2">
                <p className="text-xs capitalize text-emerald-200">{label}</p>
                <p className="mt-1 font-mono text-[10px] leading-relaxed text-zinc-300">log prior + Σ<br />weight × log likelihood</p>
              </div>
            ))}
          </div>
          <FlowArrow />
          <ProbabilityBars prediction={predictions.tfidf_naive_bayes} />
        </section>

        <section className="min-w-0 rounded-xl border border-indigo-500/25 bg-zinc-900 p-4">
          <h3 className="mb-4 text-sm font-semibold text-indigo-300">Word2Vec + Neural Net</h3>
          <p className="mb-2 text-xs font-medium text-zinc-200">Known tokens → 150 values each</p>
          <p className="mb-2 text-[11px] text-zinc-400">Vector colors and network nodes are schematic.</p>
          {!knownTokens && <p className="text-xs text-zinc-400">Waiting for embedding lookup…</p>}
          {knownTokens?.length === 0 && <p className="text-xs text-zinc-400">No known tokens · averaging produces a zero vector</p>}
          <div className="space-y-2">
            {knownTokens?.slice(0, 3).map((token, index) => (
              <div key={index} className="flex items-center gap-2">
                <span className="w-24 break-words font-mono text-xs text-indigo-200">{token}</span>
                <VectorStrip pattern={EMBEDDING_PATTERNS[index]} />
              </div>
            ))}
            {knownTokens && knownTokens.length > 3 && (
              <p className="text-xs text-zinc-400">+{knownTokens.length - 3} more known tokens</p>
            )}
          </div>
          <FlowArrow />
          <p className="mb-2 text-xs font-medium text-zinc-200">IDF-weighted average → standardize</p>
          <div className="flex items-center gap-2">
            <span className="w-24 text-xs text-zinc-400">Review vector</span>
            <VectorStrip pattern={[45, 35, 55, 45, 60, 42, 55, 50]} />
          </div>
          <FlowArrow />
          <NeuralLayers />
          <FlowArrow />
          <ProbabilityBars prediction={predictions.word2vec_neural_net} />
        </section>
      </div>
    </figure>
  );
}
