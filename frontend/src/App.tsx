import { useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';

import GradientASCII from '@/components/GradientASCII';
import { PipelineStages } from '@/components/PipelineStages';
import { ModelResultCard } from '@/components/ModelResultCard';
import { streamAnalyze } from '@/lib/api';
import { EMPTY_LIVE_RESULT, type LiveResult, type StreamEvent } from '@/lib/types';

const SAMPLE_REVIEWS = [
  "This movie was an absolute masterpiece, the acting and story blew me away.",
  "Waste of two hours. Predictable plot, flat characters, terrible pacing.",
];

function applyEvent(live: LiveResult, event: StreamEvent): LiveResult {
  switch (event.stage) {
    case 'raw':
    case 'lowercased':
    case 'punctuation_stripped':
      return { ...live, stages: { ...live.stages, [event.stage]: event.text } };
    case 'tokens':
    case 'stopwords_removed':
    case 'lemmatized':
      return { ...live, stages: { ...live.stages, [event.stage]: event.tokens } };
    case 'tfidf_top_terms':
      return {
        ...live,
        representations: { ...live.representations, tfidf_top_terms: event.terms },
      };
    case 'word2vec_known_tokens':
      return {
        ...live,
        representations: { ...live.representations, word2vec_known_tokens: event.tokens },
      };
    case 'prediction_tfidf_nb':
      return {
        ...live,
        predictions: {
          ...live.predictions,
          tfidf_naive_bayes: { label: event.label!, confidence: event.confidence! },
        },
      };
    case 'prediction_w2v_mlp':
      return {
        ...live,
        predictions: {
          ...live.predictions,
          word2vec_neural_net: { label: event.label!, confidence: event.confidence! },
        },
      };
    default:
      return live;
  }
}

function App() {
  const [input, setInput] = useState(SAMPLE_REVIEWS[0]);
  const [live, setLive] = useState<LiveResult | null>(null);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  async function handleAnalyze() {
    if (!input.trim()) return;
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setRunning(true);
    setError(null);
    setLive(EMPTY_LIVE_RESULT);

    try {
      await streamAnalyze(
        input,
        (event) => {
          if (event.stage === 'done') return;
          setLive((prev) => applyEvent(prev ?? EMPTY_LIVE_RESULT, event));
        },
        controller.signal
      );
    } catch {
      if (!controller.signal.aborted) {
        setError('Could not reach the pipeline API. Is the backend running?');
      }
    } finally {
      setRunning(false);
    }
  }

  const tfidfTerms = live?.representations.tfidf_top_terms ?? [];
  const maxTfidf = tfidfTerms[0]?.weight ?? 1;
  const w2vTokens = live?.representations.word2vec_known_tokens;

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100">
      <section className="relative isolate flex min-h-[70vh] flex-col items-center justify-center overflow-hidden border-b border-zinc-800">
        <div className="absolute inset-0 -z-10">
          <GradientASCII
            colors={['#10b981', '#6366f1', '#ec4899']}
            shape="horizon"
            cellSize={14}
            density={0.75}
            speed={running ? 1.6 : 0.7}
            flow={0.5}
            lightMode={false}
          />
        </div>
        <div className="relative z-10 px-6 text-center">
          <p className="mb-3 font-mono text-xs uppercase tracking-[0.3em] text-zinc-400">
            NLP Final Lab Project
          </p>
          <h1 className="font-heading text-5xl font-semibold tracking-tight sm:text-7xl">
            Sentiment Pipeline Lab
          </h1>
          <p className="mx-auto mt-4 max-w-xl text-zinc-300">
            Type a review. Watch it stream live through cleaning, tokenizing, lemmatizing,
            vectorizing, and two competing classifiers, stage by stage.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-4xl px-6 py-12">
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
                disabled={running}
                className="rounded-lg bg-emerald-500 px-5 py-2 font-medium text-zinc-950 transition hover:bg-emerald-400 disabled:opacity-50"
              >
                {running ? (
                  <span className="flex items-center gap-2">
                    <motion.span
                      className="h-2 w-2 rounded-full bg-zinc-950"
                      animate={{ opacity: [1, 0.2, 1] }}
                      transition={{ repeat: Infinity, duration: 0.8 }}
                    />
                    Streaming live…
                  </span>
                ) : (
                  'Run pipeline'
                )}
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
            {live && (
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
                  <PipelineStages stages={live.stages} />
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
                      {tfidfTerms.length === 0 ? (
                        <PendingDots label="waiting for vectorizer…" />
                      ) : (
                        <div className="flex flex-col gap-2">
                          {tfidfTerms.map((t, i) => (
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
                      )}
                    </div>
                    <div className="rounded-xl border border-zinc-700/60 bg-zinc-900/60 p-4">
                      <p className="mb-3 text-xs uppercase tracking-wider text-zinc-400">
                        Word2Vec-known tokens
                      </p>
                      {!w2vTokens ? (
                        <PendingDots label="waiting for embeddings…" />
                      ) : (
                        <div className="flex flex-wrap gap-2">
                          {w2vTokens.map((t, i) => (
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
                      )}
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
                      prediction={live.predictions.tfidf_naive_bayes}
                    />
                    <ModelResultCard
                      title="Word2Vec + Neural Net"
                      subtitle="Averaged embeddings, MLP classifier"
                      prediction={live.predictions.word2vec_neural_net}
                    />
                  </div>
                </section>
              </motion.div>
            )}
          </AnimatePresence>
        </main>
      </section>
    </div>
  );
}

function PendingDots({ label }: { label: string }) {
  return (
    <motion.p
      animate={{ opacity: [0.3, 1, 0.3] }}
      transition={{ repeat: Infinity, duration: 1 }}
      className="font-mono text-xs text-zinc-500"
    >
      {label}
    </motion.p>
  );
}

export default App;
