"""Trains the sentiment pipeline models and writes artifacts to MODELS_DIR.

Mirrors notebook/sentiment_analysis.ipynb so the API and notebook stay in sync.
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
from sklearn.metrics import accuracy_score, f1_score
from sklearn.model_selection import train_test_split
from sklearn.naive_bayes import MultinomialNB
from sklearn.neural_network import MLPClassifier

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


def avg_vector(tokens, model, dim):
    vecs = [model.wv[t] for t in tokens if t in model.wv]
    if not vecs:
        return np.zeros(dim)
    return np.mean(vecs, axis=0)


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
    print(f"TF-IDF + Naive Bayes -> accuracy: {nb_acc:.4f}, f1: {nb_f1:.4f}")

    w2v_model = Word2Vec(
        sentences=X_train_tok, vector_size=100, window=5, min_count=2, workers=4, seed=42
    )
    X_train_w2v = np.vstack([avg_vector(t, w2v_model, 100) for t in X_train_tok])
    X_test_w2v = np.vstack([avg_vector(t, w2v_model, 100) for t in X_test_tok])

    mlp_model = MLPClassifier(
        hidden_layer_sizes=(64, 32), max_iter=500, random_state=42, early_stopping=True
    )
    mlp_model.fit(X_train_w2v, y_train)
    mlp_preds = mlp_model.predict(X_test_w2v)
    mlp_acc = accuracy_score(y_test, mlp_preds)
    mlp_f1 = f1_score(y_test, mlp_preds)
    print(f"Word2Vec + MLP -> accuracy: {mlp_acc:.4f}, f1: {mlp_f1:.4f}")

    os.makedirs(MODELS_DIR, exist_ok=True)
    with open(os.path.join(MODELS_DIR, "tfidf_vectorizer.pkl"), "wb") as f:
        pickle.dump(tfidf, f)
    with open(os.path.join(MODELS_DIR, "nb_model.pkl"), "wb") as f:
        pickle.dump(nb_model, f)
    with open(os.path.join(MODELS_DIR, "mlp_model.pkl"), "wb") as f:
        pickle.dump(mlp_model, f)
    w2v_model.save(os.path.join(MODELS_DIR, "word2vec.model"))
    with open(os.path.join(MODELS_DIR, "metrics.json"), "w") as f:
        json.dump(
            {
                "tfidf_nb": {"accuracy": nb_acc, "f1": nb_f1},
                "word2vec_mlp": {"accuracy": mlp_acc, "f1": mlp_f1},
            },
            f,
            indent=2,
        )
    print("Saved artifacts to", MODELS_DIR)


if __name__ == "__main__":
    main()
