import { ArrowDown, ChevronDown } from 'lucide-react';

const PATHS = [
  {
    title: 'TF-IDF + Naive Bayes',
    color: 'text-emerald-300',
    steps: [
      {
        title: 'TF-IDF vector',
        shape: 'Up to 10,000 features',
        detail: 'Turn single words and adjacent word pairs from the training vocabulary into a sparse vector. TF-IDF gives more weight to terms that are frequent in the review and rarer across training reviews.',
      },
      {
        title: 'Multinomial Naive Bayes',
        shape: 'One score per class',
        detail: 'Start with each class’s learned log prior. Add the learned log likelihoods of the review’s terms, weighted by their TF-IDF values.',
      },
      {
        title: 'Sentiment probabilities',
        shape: 'Negative / positive',
        detail: 'Normalize the two class scores into probabilities. The model returns the more probable label and its probability.',
      },
    ],
  },
  {
    title: 'Word2Vec + Neural Net',
    color: 'text-indigo-300',
    steps: [
      {
        title: 'Word embedding lookup',
        shape: '150 values per known token',
        detail: 'Look up a learned Word2Vec vector for each token in the embedding vocabulary. Skip unknown tokens.',
      },
      {
        title: 'Weighted average + scaling',
        shape: '150 values per review',
        detail: 'Average the vectors using learned inverse document frequency (IDF) weights. Use a zero vector when no tokens are known, then standardize each feature using training statistics.',
      },
      {
        title: 'Neural net → sentiment',
        shape: '150 inputs → 128 → 64 → 1',
        detail: 'Two fully connected ReLU layers transform the review vector. The final sigmoid gives the positive probability. Its complement gives the negative probability.',
      },
    ],
  },
];

export function ModelFlow() {
  return (
    <figure className="mb-6 rounded-2xl border border-zinc-700/60 bg-zinc-950/80 p-4 sm:p-6">
      <figcaption className="font-heading text-lg font-semibold text-zinc-100">
        From tokens to sentiment
      </figcaption>
      <div className="mt-4 rounded-lg border border-zinc-700 bg-zinc-900 px-4 py-3 text-center">
        <p className="text-sm font-medium text-zinc-100">Cleaned tokens</p>
        <p className="mt-1 text-xs text-zinc-400">After stopword removal and lemmatization</p>
      </div>
      <div className="grid gap-x-5 gap-y-4 sm:grid-cols-2">
        {PATHS.map(({ title, color, steps }) => (
          <div key={title} className="min-w-0">
            <ArrowDown aria-hidden="true" className="mx-auto my-2 size-4 text-zinc-500" />
            <h3 className={`mb-3 text-center text-sm font-semibold ${color}`}>{title}</h3>
            <ol className="space-y-2">
              {steps.map(({ title: stepTitle, shape, detail }, index) => (
                <li key={stepTitle}>
                  {index > 0 && <ArrowDown aria-hidden="true" className="mx-auto mb-2 size-4 text-zinc-500" />}
                  <details className="group rounded-lg border border-zinc-700/70 bg-zinc-900">
                    <summary className="flex cursor-pointer list-none items-center justify-between gap-2 rounded-lg px-3 py-2.5 hover:bg-zinc-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-400 [&::-webkit-details-marker]:hidden">
                      <span>
                        <span className="block text-sm font-medium text-zinc-100">{stepTitle}</span>
                        <span className={`mt-1 block font-mono text-xs ${color}`}>{shape}</span>
                      </span>
                      <ChevronDown aria-hidden="true" className="size-4 shrink-0 text-zinc-400 group-open:rotate-180" />
                    </summary>
                    <p className="px-3 pb-3 text-xs leading-relaxed text-zinc-300">{detail}</p>
                  </details>
                </li>
              ))}
            </ol>
          </div>
        ))}
      </div>
    </figure>
  );
}
