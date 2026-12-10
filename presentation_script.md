# Presentation Narration Script — Sentiment Pipeline Lab
*(NLP Final Lab Project — target runtime ~3.5-4 minutes, ~560 spoken words)*

---

## SCENE 1 — The problem and the dataset

**On-screen visual:** Title card "Sentiment Pipeline Lab," then a quick cut to the notebook, scrolled to the markdown cell listing the pipeline steps, then to the `movie_reviews` load cell showing `df.shape` and the pos/neg value counts.

**Narration:**
"For this project I built a full sentiment analysis pipeline on NLTK's movie_reviews corpus, two thousand labeled reviews, split evenly between positive and negative. The assignment suggested comparing TF-IDF with Naive Bayes against Word2Vec with a neural network, so that's exactly what I did, but I wanted to actually understand why you'd pick one over the other, not just run both and report numbers."

**Duration:** ~20 seconds

---

## SCENE 2 — Preprocessing pipeline

**On-screen visual:** Notebook cell with the `preprocess()` function, zoomed in on each line as it's mentioned. Overlay text labels appear next to each step: Lowercase, Strip punctuation, Tokenize, Remove stopwords, Lemmatize.

**Narration:**
"Every review goes through the same five steps. First everything gets lowercased. Then punctuation and digits are stripped out with regex. The text is tokenized using NLTK's word tokenizer. Stopwords like 'the' and 'and' are removed, since they carry no sentiment signal. And finally each remaining word is lemmatized with WordNet, so 'loved' and 'loving' collapse down to 'love.' This exact sequence is mirrored later in the backend API, so the live demo can show these same five stages happening in real time."

**Duration:** ~25 seconds

---

## SCENE 3 — Two representations, two models

**On-screen visual:** Split screen or side-by-side diagram: left side "TF-IDF + Multinomial Naive Bayes," right side "Word2Vec + MLP Neural Network." Cut briefly to the two notebook cells building each pipeline.

**Narration:**
"For representation, I compared two very different approaches. The first is TF-IDF with unigrams and bigrams, feeding a Multinomial Naive Bayes classifier, a classic, fast, interpretable baseline. The second is Word2Vec, trained with skip-gram on the training tokens at a hundred and fifty dimensions, with each review represented as a TF-IDF-weighted average of its word vectors rather than a plain mean, so a word like 'masterpiece' pulls the sentence vector harder than a generic word like 'movie.' Those averaged vectors get scaled and fed into an MLP classifier. The point of comparing them is to see whether a dense, semantic embedding actually beats a sparse bag-of-words model on a dataset this size."

**Duration:** ~30 seconds

---

## SCENE 4 — The bug: what went wrong with Word2Vec+MLP

**On-screen visual:** A "before" screen showing a rough accuracy number, 62.5%, maybe styled like a red warning. Then cut to the notebook, highlighting the `weighted_avg_vector` function and the `StandardScaler` lines, as if annotating the fix.

**Narration:**
"The most interesting part of this project wasn't the final numbers, it was getting the Word2Vec model to work at all. My first version just averaged the word vectors naively, with no weighting, and fed them straight into the MLP with no scaling. Accuracy came out around sixty two and a half percent, barely better than a coin flip, even though the embeddings themselves looked reasonable on their own. The problem was two-fold. Unweighted averaging let common, low-information words dominate the sentence vector just as much as the words that actually carried sentiment. And the raw embedding features had wildly different scales across dimensions, which neural nets are very sensitive to. So I switched to TF-IDF-weighted averaging to emphasize distinctive words, and added a StandardScaler before the MLP. That combination took accuracy from sixty two and a half percent up to around seventy eight percent. Neither fix alone would have gotten there, it took diagnosing both problems."

**Duration:** ~40 seconds

---

## SCENE 5 — Proving it with cross-validation

**On-screen visual:** Notebook cell for the 5-fold StratifiedKFold loop, scrolling past the fold-by-fold refitting code. Then a simple bar chart or table: TF-IDF + NB: 81.75% ± 0.55%, Word2Vec + MLP: 78.05% ± 0.86%.

**Narration:**
"A single train-test split can be lucky or unlucky, so I ran five-fold stratified cross-validation, refitting the vectorizer, the Word2Vec model, the scaler, and both classifiers inside every single fold, so nothing leaks from validation data into training. Across those five folds, TF-IDF with Naive Bayes landed at eighty one point seven five percent accuracy, plus or minus zero point five five. Word2Vec with the MLP landed at seventy eight percent, plus or minus zero point eight six. So on this dataset, at this size, the simpler bag-of-words model actually wins, and wins consistently, not just on one lucky split."

**Duration:** ~25 seconds

---

## SCENE 6 — The live demo website

**On-screen visual:** Screen recording of the actual React frontend. Type a review sentence into the input box. Show the beam animation chasing through Input, Preprocessing, Representation, Models. Show word chips flying out, stopwords striking through and fading, lemma-morph arrows on surviving words. Show the TF-IDF top terms, then the split-flap POSITIVE/NEGATIVE boards with confidence bars for both models. Briefly show the model spec cards and the accuracy badge cards.

**Narration:**
"To make this concrete, I built a live web demo. You type a sentence, and the backend streams each pipeline stage back as it happens, lowercasing, punctuation stripped, tokens, stopwords removed, lemmatized, right through to the TF-IDF top terms and the Word2Vec known tokens. On screen, words fly out of the sentence, stopwords strike through and fade, and surviving words get a little morph arrow showing their lemma. A gradient beam tracks which stage is active. Both models then flip their predictions on split-flap boards, like an airport display, each with its own confidence bar, so you can watch Naive Bayes and the MLP agree or disagree on the same sentence in real time. There are also spec cards showing each model's actual hyperparameters, and badges showing the cross-validated accuracy I just walked through."

**Duration:** ~35 seconds

---

## SCENE 7 — Deployment and wrap-up

**On-screen visual:** Terminal running `docker compose up -d`, then the three services starting (trainer, backend, frontend) in the logs. End card with project name and a closing shot of the live site.

**Narration:**
"The whole thing deploys with a single command. Docker Compose spins up a one-shot trainer service that trains both models and writes the artifacts to a shared volume, then a FastAPI backend serves predictions from those artifacts, and an nginx frontend serves the React site, all wired together for a VPS with one `docker compose up`. Building this taught me that the hard part of NLP isn't picking an algorithm off a list, it's noticing when your results are suspiciously bad, figuring out which of several plausible causes is the real one, and proving your fix with proper validation instead of trusting a single lucky split. That's the whole project, thanks for watching."

**Duration:** ~35 seconds

---

**Total estimated narration time: ~3 minutes 50 seconds**
