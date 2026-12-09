import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Database01Icon,
  Layers01Icon,
  ChartLineData01Icon,
  CpuIcon,
} from '@hugeicons/core-free-icons';

import GradientASCII from '@/components/GradientASCII';
import BranchedMenu from '@/components/BranchedMenu';
import PaperCrumple from '@/components/PaperCrumple';
import { PipelineStages } from '@/components/PipelineStages';
import { ModelResultCard } from '@/components/ModelResultCard';
import { analyzeText } from '@/lib/api';
import type { AnalyzeResponse } from '@/lib/types';

const NAV_ITEMS = [
  {
    label: 'Pipeline',
    children: [
      { value: 'preprocessing', label: 'Preprocessing', icon: Layers01Icon },
      { value: 'representation', label: 'Representation', icon: Database01Icon },
    ],
  },
  {
    label: 'Models',
    children: [
      { value: 'tfidf-nb', label: 'TF-IDF + Naive Bayes', icon: CpuIcon },
      { value: 'w2v-mlp', label: 'Word2Vec + Neural Net', icon: ChartLineData01Icon },
    ],
  },
];

const SAMPLE_REVIEWS = [
  "This movie was an absolute masterpiece, the acting and story blew me away.",
  "Waste of two hours. Predictable plot, flat characters, terrible pacing.",
];

function App() {
  const [input, setInput] = useState(SAMPLE_REVIEWS[0]);
  const [result, setResult] = useState<AnalyzeResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleAnalyze() {
    if (!input.trim()) return;
    setLoading(true);
    setError(null);
    try {
      const data = await analyzeText(input);
      setResult(data);
    } catch {
      setError('Could not reach the pipeline API. Is the backend running?');
    } finally {
      setLoading(false);
    }
  }

  const maxTfidf = result?.representations.tfidf_top_terms[0]?.weight ?? 1;

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100">
      <section className="relative isolate flex min-h-[70vh] flex-col items-center justify-center overflow-hidden border-b border-zinc-800">
        <div className="absolute inset-0 -z-10">
          <GradientASCII
            colors={['#10b981', '#6366f1', '#ec4899']}
            shape="horizon"
            cellSize={14}
            density={0.75}
            speed={0.7}
            flow={0.5}
            lightMode={false}
          />
        </div>
        <div className="relative z-10 px-6 text-center">
          <p className="mb-3 font-mono text-xs uppercase tracking-[0.3em] text-zinc-400">
            NLP Final Lab Project
          </p>
          <h1 className="text-4xl font-bold sm:text-6xl">Sentiment Pipeline Lab</h1>
          <p className="mx-auto mt-4 max-w-xl text-zinc-300">
            Type a review. Watch it get cleaned, tokenized, lemmatized, vectorized, and
            classified by two competing models in real time.
          </p>
        </div>
      </section>

      <section className="mx-auto grid max-w-6xl gap-8 px-6 py-12 lg:grid-cols-[260px_1fr]">
        <aside className="hidden lg:block">
          <div className="sticky top-12 rounded-2xl border border-zinc-800 bg-zinc-900/60 p-4">
            <BranchedMenu
              items={NAV_ITEMS}
              defaultOpen={[0, 1]}
              color="#f4f4f5"
              accentColor="#34d399"
              lineColor="#52525b"
              width={220}
            />
          </div>
        </aside>

        <main className="flex flex-col gap-10">
          <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-6">
            <label className="mb-2 block font-mono text-xs uppercase tracking-wider text-zinc-400">
              Input text
            </label>
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              rows={4}
              className="w-full resize-none rounded-xl border border-zinc-700 bg-zinc-950 p-4 font-mono text-sm text-zinc-100 outline-none focus:border-emerald-500"
              placeholder="Paste a review..."
            />
            <div className="mt-3 flex flex-wrap items-center gap-3">
              <button
                onClick={handleAnalyze}
                disabled={loading}
                className="rounded-lg bg-emerald-500 px-5 py-2 font-medium text-zinc-950 transition hover:bg-emerald-400 disabled:opacity-50"
              >
                {loading ? 'Running pipeline…' : 'Run pipeline'}
              </button>
              {SAMPLE_REVIEWS.map((s) => (
                <button
                  key={s}
                  onClick={() => setInput(s)}
                  className="rounded-lg border border-zinc-700 px-3 py-1.5 text-xs text-zinc-400 hover:border-zinc-500 hover:text-zinc-200"
                >
                  sample: {s.slice(0, 24)}…
                </button>
              ))}
            </div>
            {error && <p className="mt-3 text-sm text-rose-400">{error}</p>}
          </div>

          <AnimatePresence mode="wait">
            {result && (
              <motion.div
                key="results"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="flex flex-col gap-10"
              >
                <section id="preprocessing">
                  <h2 className="mb-4 font-mono text-sm uppercase tracking-wider text-emerald-400">
                    01 · Preprocessing
                  </h2>
                  <PipelineStages stages={result.stages} />
                </section>

                <section id="representation">
                  <h2 className="mb-4 font-mono text-sm uppercase tracking-wider text-emerald-400">
                    02 · Representation
                  </h2>
                  <div className="grid gap-6 sm:grid-cols-2">
                    <div className="rounded-xl border border-zinc-700/60 bg-zinc-900/60 p-4">
                      <p className="mb-3 text-xs uppercase tracking-wider text-zinc-400">
                        TF-IDF top terms
                      </p>
                      <div className="flex flex-col gap-2">
                        {result.representations.tfidf_top_terms.map((t, i) => (
                          <div key={t.term} className="flex items-center gap-2">
                            <span className="w-24 truncate font-mono text-xs text-zinc-300">
                              {t.term}
                            </span>
                            <div className="h-2 flex-1 overflow-hidden rounded-full bg-zinc-800">
                              <motion.div
                                initial={{ width: 0 }}
                                animate={{ width: `${(t.weight / maxTfidf) * 100}%` }}
                                transition={{ delay: i * 0.05, duration: 0.5 }}
                                className="h-full bg-indigo-500"
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                    <div className="rounded-xl border border-zinc-700/60 bg-zinc-900/60 p-4">
                      <p className="mb-3 text-xs uppercase tracking-wider text-zinc-400">
                        Word2Vec-known tokens
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {result.representations.word2vec_known_tokens.map((t, i) => (
                          <motion.span
                            key={`${t}-${i}`}
                            initial={{ opacity: 0, scale: 0.8 }}
                            animate={{ opacity: 1, scale: 1 }}
                            transition={{ delay: i * 0.03 }}
                            className="rounded-full bg-pink-500/15 px-3 py-1 text-xs text-pink-300"
                          >
                            {t}
                          </motion.span>
                        ))}
                      </div>
                    </div>
                  </div>
                </section>

                <section id="models">
                  <h2 className="mb-4 font-mono text-sm uppercase tracking-wider text-emerald-400">
                    03 · Model verdicts
                  </h2>
                  <div className="grid gap-6 sm:grid-cols-2">
                    <ModelResultCard
                      title="TF-IDF + Naive Bayes"
                      subtitle="Bag-of-ngrams, probabilistic classifier"
                      prediction={result.predictions.tfidf_naive_bayes}
                    />
                    <ModelResultCard
                      title="Word2Vec + Neural Net"
                      subtitle="Averaged embeddings, MLP classifier"
                      prediction={result.predictions.word2vec_neural_net}
                    />
                  </div>
                </section>
              </motion.div>
            )}
          </AnimatePresence>

          <section className="flex flex-col items-center gap-4 border-t border-zinc-800 pt-10">
            <h2 className="font-mono text-sm uppercase tracking-wider text-zinc-500">
              trained in the notebook
            </h2>
            <PaperCrumple
              src="/pipeline-diagram.svg"
              alt="Pipeline architecture diagram"
              width={320}
              height={400}
              sceneHeight={480}
              paperColor="#f4f0e8"
            />
          </section>
        </main>
      </section>
    </div>
  );
}

export default App;
