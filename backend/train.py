"""Trains the sentiment pipeline models and writes artifacts to MODELS_DIR.

Mirrors notebook/AbedAlRidaNehme_NLP_Final_Lab.ipynb so the API and notebook stay in sync.
Run inside the backend Docker image: `docker compose run --rm backend python train.py`
"""
import json
import os
import pickle
import random
import re
import string

import nltk
import numpy as np
from gensim.models import Word2Vec
from nltk.corpus import movie_reviews, stopwords
from nltk.stem import WordNetLemmatizer
from nltk.tokenize import word_tokenize
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics import accuracy_score, confusion_matrix, f1_score
from sklearn.model_selection import StratifiedKFold, train_test_split
from sklearn.naive_bayes import MultinomialNB
from sklearn.neural_network import MLPClassifier
from sklearn.preprocessing import StandardScaler

MODELS_DIR = os.environ.get("MODELS_DIR", "/app/models")

for pkg in ["movie_reviews", "stopwords", "punkt", "punkt_tab", "wordnet", "omw-1.4"]:
    nltk.download(pkg, quiet=True)

random.seed(42)
np.random.seed(42)

STOP_WORDS = set(stopwords.words("english"))
LEMMATIZER = WordNetLemmatizer()
PUNCT_RE = re.compile(f"[{re.escape(string.punctuation)}]")
DIGIT_RE = re.compile(r"\d+")


def preprocess(text: str) -> list[str]:
    text = text.lower()
    text = PUNCT_RE.sub(" ", text)
    text = DIGIT_RE.sub(" ", text)
    tokens = word_tokenize(text)
    tokens = [t for t in tokens if t.isalpha() and t not in STOP_WORDS]
    return [LEMMATIZER.lemmatize(t) for t in tokens]


def weighted_avg_vector(tokens, model, word_weights, dim):
    """TF-IDF-weighted average of word vectors: pulls the representation
    toward distinctive words (e.g. "masterpiece") instead of giving
    common-but-known words (e.g. "movie") equal say."""
    vecs, weights = [], []
    for t in tokens:
        if t in model.wv:
            vecs.append(model.wv[t])
            weights.append(word_weights.get(t, 1.0))
    if not vecs:
        return np.zeros(dim)
    vecs = np.array(vecs)
    weights = np.array(weights).reshape(-1, 1)
    return (vecs * weights).sum(axis=0) / weights.sum()


def cross_validate_models(tokens_list, clean_texts, labels, n_splits=5):
    """5-fold stratified CV, refitting every step (TF-IDF, Word2Vec, scaler,
    both classifiers) inside each fold so no information leaks from the
    held-out fold into training. Gives an honest accuracy estimate instead
    of trusting a single lucky train/test split."""
    tokens_arr = np.array(tokens_list, dtype=object)
    texts_arr = np.array(clean_texts, dtype=object)
    labels_arr = np.array(labels)

    skf = StratifiedKFold(n_splits=n_splits, shuffle=True, random_state=42)
    nb_scores, mlp_scores = [], []

    for fold, (train_idx, val_idx) in enumerate(skf.split(texts_arr, labels_arr), start=1):
        fold_tfidf = TfidfVectorizer(max_features=10000, ngram_range=(1, 2), min_df=2)
        fold_X_train_tfidf = fold_tfidf.fit_transform(texts_arr[train_idx])
        fold_X_val_tfidf = fold_tfidf.transform(texts_arr[val_idx])

        fold_nb = MultinomialNB()
        fold_nb.fit(fold_X_train_tfidf, labels_arr[train_idx])
        nb_acc = accuracy_score(labels_arr[val_idx], fold_nb.predict(fold_X_val_tfidf))
        nb_scores.append(nb_acc)

        fold_w2v = Word2Vec(
            sentences=list(tokens_arr[train_idx]),
            vector_size=150, window=7, min_count=1, sg=1, epochs=20, workers=4, seed=42,
        )
        fold_idf = TfidfVectorizer(ngram_range=(1, 1), min_df=1)
        fold_idf.fit(texts_arr[train_idx])
        fold_weights = dict(zip(fold_idf.get_feature_names_out(), fold_idf.idf_))

        fold_X_train_w2v = np.vstack(
            [weighted_avg_vector(t, fold_w2v, fold_weights, 150) for t in tokens_arr[train_idx]]
        )
        fold_X_val_w2v = np.vstack(
            [weighted_avg_vector(t, fold_w2v, fold_weights, 150) for t in tokens_arr[val_idx]]
        )
        fold_scaler = StandardScaler()
        fold_X_train_w2v = fold_scaler.fit_transform(fold_X_train_w2v)
        fold_X_val_w2v = fold_scaler.transform(fold_X_val_w2v)

        fold_mlp = MLPClassifier(
            hidden_layer_sizes=(128, 64), alpha=1e-3, max_iter=2000,
            random_state=42, early_stopping=True, n_iter_no_change=20,
        )
        fold_mlp.fit(fold_X_train_w2v, labels_arr[train_idx])
        mlp_acc = accuracy_score(labels_arr[val_idx], fold_mlp.predict(fold_X_val_w2v))
        mlp_scores.append(mlp_acc)

        print(f"  fold {fold}/{n_splits} -> NB acc {nb_acc:.4f} | W2V+MLP acc {mlp_acc:.4f}")

    return {
        "tfidf_nb": {"mean_accuracy": float(np.mean(nb_scores)), "std_accuracy": float(np.std(nb_scores))},
        "word2vec_mlp": {"mean_accuracy": float(np.mean(mlp_scores)), "std_accuracy": float(np.std(mlp_scores))},
    }


def main():
    if os.path.exists(os.path.join(MODELS_DIR, "metrics.json")):
        print("Artifacts already present in", MODELS_DIR, "- skipping training.")
        return

    doc_ids = movie_reviews.fileids()
    texts, labels = [], []
    for fid in doc_ids:
        texts.append(movie_reviews.raw(fid))
        labels.append(1 if movie_reviews.categories(fid)[0] == "pos" else 0)

    tokens_list = [preprocess(t) for t in texts]
    clean_texts = [" ".join(toks) for toks in tokens_list]

    print("Running 5-fold stratified cross-validation (full refit per fold)...")
    cv_results = cross_validate_models(tokens_list, clean_texts, labels)
    print(
        f"CV TF-IDF+NB: {cv_results['tfidf_nb']['mean_accuracy']:.4f} "
        f"+/- {cv_results['tfidf_nb']['std_accuracy']:.4f}"
    )
    print(
        f"CV Word2Vec+MLP: {cv_results['word2vec_mlp']['mean_accuracy']:.4f} "
        f"+/- {cv_results['word2vec_mlp']['std_accuracy']:.4f}"
    )

    X_train_tok, X_test_tok, X_train_text, X_test_text, y_train, y_test = train_test_split(
        tokens_list, clean_texts, labels, test_size=0.2, random_state=42, stratify=labels
    )

    tfidf = TfidfVectorizer(max_features=10000, ngram_range=(1, 2), min_df=2)
    X_train_tfidf = tfidf.fit_transform(X_train_text)
    X_test_tfidf = tfidf.transform(X_test_text)

    nb_model = MultinomialNB()
    nb_model.fit(X_train_tfidf, y_train)
    nb_preds = nb_model.predict(X_test_tfidf)
    nb_acc = accuracy_score(y_test, nb_preds)
    nb_f1 = f1_score(y_test, nb_preds)
    nb_cm = confusion_matrix(y_test, nb_preds).tolist()
    print(f"TF-IDF + Naive Bayes -> accuracy: {nb_acc:.4f}, f1: {nb_f1:.4f}")

    VEC_DIM = 150
    w2v_model = Word2Vec(
        sentences=X_train_tok,
        vector_size=VEC_DIM,
        window=7,
        min_count=1,
        sg=1,  # skip-gram: better for small corpora / rare sentiment-bearing words
        epochs=20,
        workers=4,
        seed=42,
    )

    # Unigram IDF weights (separate from the bigram-mixed TF-IDF above) used
    # purely to weight word vectors when averaging a sentence's embedding.
    idf_vectorizer = TfidfVectorizer(ngram_range=(1, 1), min_df=1)
    idf_vectorizer.fit(X_train_text)
    word_weights = dict(zip(idf_vectorizer.get_feature_names_out(), idf_vectorizer.idf_))

    X_train_w2v = np.vstack(
        [weighted_avg_vector(t, w2v_model, word_weights, VEC_DIM) for t in X_train_tok]
    )
    X_test_w2v = np.vstack(
        [weighted_avg_vector(t, w2v_model, word_weights, VEC_DIM) for t in X_test_tok]
    )

    scaler = StandardScaler()
    X_train_w2v_scaled = scaler.fit_transform(X_train_w2v)
    X_test_w2v_scaled = scaler.transform(X_test_w2v)

    mlp_model = MLPClassifier(
        hidden_layer_sizes=(128, 64),
        alpha=1e-3,
        max_iter=2000,
        random_state=42,
        early_stopping=True,
        n_iter_no_change=20,
    )
    mlp_model.fit(X_train_w2v_scaled, y_train)
    mlp_preds = mlp_model.predict(X_test_w2v_scaled)
    mlp_acc = accuracy_score(y_test, mlp_preds)
    mlp_f1 = f1_score(y_test, mlp_preds)
    mlp_cm = confusion_matrix(y_test, mlp_preds).tolist()
    print(f"Word2Vec + MLP -> accuracy: {mlp_acc:.4f}, f1: {mlp_f1:.4f}")

    os.makedirs(MODELS_DIR, exist_ok=True)
    with open(os.path.join(MODELS_DIR, "tfidf_vectorizer.pkl"), "wb") as f:
        pickle.dump(tfidf, f)
    with open(os.path.join(MODELS_DIR, "nb_model.pkl"), "wb") as f:
        pickle.dump(nb_model, f)
    with open(os.path.join(MODELS_DIR, "mlp_model.pkl"), "wb") as f:
        pickle.dump(mlp_model, f)
    with open(os.path.join(MODELS_DIR, "scaler.pkl"), "wb") as f:
        pickle.dump(scaler, f)
    with open(os.path.join(MODELS_DIR, "word_weights.pkl"), "wb") as f:
        pickle.dump(word_weights, f)
    w2v_model.save(os.path.join(MODELS_DIR, "word2vec.model"))
    with open(os.path.join(MODELS_DIR, "metrics.json"), "w") as f:
        json.dump(
            {
                "tfidf_nb": {
                    "accuracy": nb_acc,
                    "f1": nb_f1,
                    "cv": cv_results["tfidf_nb"],
                    "confusion_matrix": nb_cm,
                },
                "word2vec_mlp": {
                    "accuracy": mlp_acc,
                    "f1": mlp_f1,
                    "cv": cv_results["word2vec_mlp"],
                    "confusion_matrix": mlp_cm,
                },
                "confusion_matrix_labels": ["neg", "pos"],
                "test_set_size": len(y_test),
            },
            f,
            indent=2,
        )
    print("Saved artifacts to", MODELS_DIR)


if __name__ == "__main__":
    main()
