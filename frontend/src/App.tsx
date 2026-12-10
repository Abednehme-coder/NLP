import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';

import GradientASCII from '@/components/GradientASCII';
import { PipelineStages } from '@/components/PipelineStages';
import { ModelResultCard } from '@/components/ModelResultCard';
import { ModelFlow } from '@/components/ModelFlow';
import { AnimatedBeam } from '@/components/AnimatedBeam';
import ClickSpark from '@/components/ClickSpark';
import ReflectiveCard from '@/components/ReflectiveCard';
import { ModelSpec } from '@/components/ModelSpec';
import ShapeWaves from '@/components/ShapeWaves';
import GlareHover from '@/components/GlareHover';
import { ConfusionMatrix } from '@/components/ConfusionMatrix';
import FlipCard from '@/components/FlipCard';
import { streamAnalyze, fetchMetrics } from '@/lib/api';
import {
  EMPTY_LIVE_RESULT,
  type LiveResult,
  type StreamEvent,
  type MetricsResponse,
} from '@/lib/types';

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
  const [runToken, setRunToken] = useState(0);
  const [shapeWavesFailed, setShapeWavesFailed] = useState(false);
  const [modelsShapeWavesFailed, setModelsShapeWavesFailed] = useState(false);
  const [metrics, setMetrics] = useState<MetricsResponse | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    fetchMetrics()
      .then(setMetrics)
      .catch(() => {});
  }, []);

  const mainRef = useRef<HTMLDivElement>(null);
  const inputCardRef = useRef<HTMLDivElement>(null);
  const preHeaderRef = useRef<HTMLHeadingElement>(null);
  const repHeaderRef = useRef<HTMLHeadingElement>(null);
  const modelsHeaderRef = useRef<HTMLHeadingElement>(null);

  async function handleAnalyze() {
    if (!input.trim()) return;
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setRunning(true);
    setError(null);
    setLive(EMPTY_LIVE_RESULT);
    setRunToken((n) => n + 1);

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

  // Each beam pulses only while the pipeline is actually in that segment,
  // so the glow chases the real stream position down the page instead of
  // every beam lighting up for the whole run.
  const preprocessingDone = live?.stages.lemmatized !== undefined;
  const representationDone = tfidfTerms.length > 0 && w2vTokens !== undefined;
  const predictionsDone =
    live?.predictions.tfidf_naive_bayes !== undefined &&
    live?.predictions.word2vec_neural_net !== undefined;

  const beam1Active = running && !preprocessingDone;
  const beam2Active = running && preprocessingDone && !representationDone;
  const beam3Active = running && representationDone && !predictionsDone;

  // Page follows the pipeline as it streams: scroll to whichever section is
  // currently active each time the run crosses into it.
  useEffect(() => {
    if (runToken === 0) return;
    preHeaderRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [runToken]);

  useEffect(() => {
    if (!preprocessingDone) return;
    repHeaderRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [preprocessingDone, runToken]);

  useEffect(() => {
    if (!representationDone) return;
    modelsHeaderRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [representationDone, runToken]);

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100">
      <section className="relative isolate flex min-h-[70vh] flex-col items-center justify-center overflow-hidden">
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

      <section className="relative isolate overflow-hidden py-14">
        {!modelsShapeWavesFailed && (
          <div className="absolute inset-0 -z-10">
            <ShapeWaves
              text=""
              color="#27272a"
              hoverColor="#34d399"
              backgroundColor="#09090b"
              cellSize={9}
              glow={0.25}
              interactive
              onError={() => setModelsShapeWavesFailed(true)}
            />
          </div>
        )}
        <div className="mx-auto max-w-4xl px-6">
        <h2 className="font-heading mb-6 text-center text-2xl font-semibold tracking-tight">
          Meet the models
        </h2>
        <p className="mb-4 text-center font-mono text-xs uppercase tracking-wider text-zinc-500">
          Click a card to see its build plan
        </p>
        <div className="flex flex-wrap items-center justify-center gap-10">
          <FlipCard
            tilt={false}
            width={260}
            height={340}
            radius={20}
            background="#18181b"
            front={
              <ReflectiveCard
                name="TF-IDF + Naive Bayes"
                role="Bag-of-ngrams, probabilistic classifier"
                badge="Classical ML"
                status="81.5% acc"
                statusColor="#34d399"
                idLabel="5-fold CV accuracy"
                idValue="81.8% ± 0.6%"
                tint="#34d399"
                width={260}
                height={340}
                radius={20}
              />
            }
            back={
              <div className="h-full overflow-auto p-5">
                <ModelSpec
                  bare
                  title="Build plan"
                  accent="#34d399"
                  steps={[
                    { label: 'Vectorize', detail: 'TfidfVectorizer(ngram_range=(1,2), max_features=10000, min_df=2)' },
                    { label: 'Classify', detail: 'MultinomialNB()' },
                    { label: 'Validate', detail: '5-fold StratifiedKFold, refit per fold' },
                  ]}
                />
              </div>
            }
          />
          <FlipCard
            tilt={false}
            width={260}
            height={340}
            radius={20}
            background="#18181b"
            front={
              <ReflectiveCard
                name="Word2Vec + Neural Net"
                role="IDF-weighted embeddings, MLP classifier"
                badge="Embeddings"
                status="78.0% acc"
                statusColor="#6366f1"
                idLabel="5-fold CV accuracy"
                idValue="78.1% ± 0.9%"
                tint="#6366f1"
                width={260}
                height={340}
                radius={20}
              />
            }
            back={
              <div className="h-full overflow-auto p-5">
                <ModelSpec
                  bare
                  title="Build plan"
                  accent="#6366f1"
                  steps={[
                    { label: 'Embed', detail: 'Word2Vec(vector_size=150, window=7, sg=1, epochs=20)' },
                    { label: 'Average', detail: 'IDF-weighted mean of word vectors per review' },
                    { label: 'Scale', detail: 'StandardScaler' },
                    { label: 'Classify', detail: 'MLPClassifier(hidden_layer_sizes=(128,64), alpha=1e-3)' },
                  ]}
                />
              </div>
            }
          />
        </div>

        {metrics && (
          <div className="mx-auto mt-8 flex max-w-3xl flex-col gap-6 sm:flex-row">
            <ConfusionMatrix
              title={`TF-IDF + Naive Bayes — held-out test (n=${metrics.test_set_size})`}
              accent="#34d399"
              matrix={metrics.tfidf_nb.confusion_matrix}
              labels={metrics.confusion_matrix_labels}
            />
            <ConfusionMatrix
              title={`Word2Vec + Neural Net — held-out test (n=${metrics.test_set_size})`}
              accent="#6366f1"
              matrix={metrics.word2vec_mlp.confusion_matrix}
              labels={metrics.confusion_matrix_labels}
            />
          </div>
        )}
        </div>
      </section>

      <section className="mx-auto max-w-4xl px-6 pb-12">
        <main ref={mainRef} className="relative flex flex-col gap-10">
          {live && (
            <>
              <AnimatedBeam
                containerRef={mainRef}
                fromRef={inputCardRef}
                toRef={preHeaderRef}
                active={beam1Active}
                done={preprocessingDone}
                recalcTrigger={live}
              />
              <AnimatedBeam
                containerRef={mainRef}
                fromRef={preHeaderRef}
                toRef={repHeaderRef}
                active={beam2Active}
                done={representationDone}
                recalcTrigger={live}
              />
              <AnimatedBeam
                containerRef={mainRef}
                fromRef={repHeaderRef}
                toRef={modelsHeaderRef}
                active={beam3Active}
                done={predictionsDone}
                recalcTrigger={live}
              />
            </>
          )}

          <div ref={inputCardRef} className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-6">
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
              <ClickSpark sparkColor="#34d399" sparkCount={10} sparkRadius={22} duration={450} disabled={running}>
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
              </ClickSpark>
              {SAMPLE_REVIEWS.map((s) => (
                <GlareHover
                  key={s}
                  width="auto"
                  height="auto"
                  borderRadius="0.5rem"
                  glareColor="#34d399"
                  glareOpacity={0.3}
                  transitionDuration={400}
                >
                  <button
                    onClick={() => setInput(s)}
                    className="rounded-lg border border-zinc-700 px-3 py-1.5 text-xs text-zinc-400 hover:border-zinc-500 hover:text-zinc-200"
                  >
                    sample: {s.slice(0, 24)}…
                  </button>
                </GlareHover>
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
                  <h2
                    ref={preHeaderRef}
                    className="mb-4 font-mono text-sm uppercase tracking-wider text-emerald-400"
                  >
                    01 · Preprocessing
                  </h2>
                  <PipelineStages stages={live.stages} />
                </section>

                <section id="representation">
                  <h2
                    ref={repHeaderRef}
                    className="mb-4 font-mono text-sm uppercase tracking-wider text-emerald-400"
                  >
                    02 · Representation
                  </h2>
                  {preprocessingDone && <ModelFlow />}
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
                  <h2
                    ref={modelsHeaderRef}
                    className="mb-4 font-mono text-sm uppercase tracking-wider text-emerald-400"
                  >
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

      {!shapeWavesFailed && (
        <section className="h-56 w-full">
          <ShapeWaves
            text="SENTIMENT LAB"
            color="#3f3f46"
            hoverColor="#34d399"
            backgroundColor="#09090b"
            cellSize={9}
            glow={0.4}
            interactive
            onError={() => setShapeWavesFailed(true)}
          />
        </section>
      )}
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
