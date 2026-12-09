import os
import pickle
import re
import string

import numpy as np
import nltk
from gensim.models import Word2Vec
from nltk.corpus import stopwords
from nltk.stem import WordNetLemmatizer
from nltk.tokenize import word_tokenize

MODELS_DIR = os.environ.get("MODELS_DIR", "/app/models")

for pkg in ["stopwords", "punkt", "punkt_tab", "wordnet", "omw-1.4"]:
    try:
        nltk.data.find(pkg)
    except LookupError:
        nltk.download(pkg, quiet=True)

STOP_WORDS = set(stopwords.words("english"))
LEMMATIZER = WordNetLemmatizer()
PUNCT_RE = re.compile(f"[{re.escape(string.punctuation)}]")
DIGIT_RE = re.compile(r"\d+")


class SentimentPipeline:
    def __init__(self, models_dir: str = MODELS_DIR):
        with open(os.path.join(models_dir, "tfidf_vectorizer.pkl"), "rb") as f:
            self.tfidf = pickle.load(f)
        with open(os.path.join(models_dir, "nb_model.pkl"), "rb") as f:
            self.nb_model = pickle.load(f)
        with open(os.path.join(models_dir, "mlp_model.pkl"), "rb") as f:
            self.mlp_model = pickle.load(f)
        with open(os.path.join(models_dir, "scaler.pkl"), "rb") as f:
            self.scaler = pickle.load(f)
        with open(os.path.join(models_dir, "word_weights.pkl"), "rb") as f:
            self.word_weights = pickle.load(f)
        self.w2v = Word2Vec.load(os.path.join(models_dir, "word2vec.model"))

    def _weighted_avg_vector(self, tokens: list[str]) -> np.ndarray:
        dim = self.w2v.vector_size
        vecs, weights = [], []
        for t in tokens:
            if t in self.w2v.wv:
                vecs.append(self.w2v.wv[t])
                weights.append(self.word_weights.get(t, 1.0))
        if not vecs:
            return np.zeros(dim)
        vecs = np.array(vecs)
        weights = np.array(weights).reshape(-1, 1)
        return (vecs * weights).sum(axis=0) / weights.sum()

    def analyze(self, raw_text: str) -> dict:
        lowered = raw_text.lower()
        no_punct = PUNCT_RE.sub(" ", lowered)
        no_digits = DIGIT_RE.sub(" ", no_punct)
        tokens_all = word_tokenize(no_digits)
        tokens_alpha = [t for t in tokens_all if t.isalpha()]
        tokens_no_stop = [t for t in tokens_alpha if t not in STOP_WORDS]
        lemmas = [LEMMATIZER.lemmatize(t) for t in tokens_no_stop]
        clean_text = " ".join(lemmas)

        tfidf_vec = self.tfidf.transform([clean_text])
        feature_names = self.tfidf.get_feature_names_out()
        row = tfidf_vec.tocoo()
        top_terms = sorted(zip(row.col, row.data), key=lambda x: -x[1])[:10]
        top_tfidf_terms = [
            {"term": feature_names[idx], "weight": round(float(weight), 4)}
            for idx, weight in top_terms
        ]

        nb_pred = int(self.nb_model.predict(tfidf_vec)[0])
        nb_proba = self.nb_model.predict_proba(tfidf_vec)[0]
        nb_confidence = float(nb_proba[nb_pred])

        w2v_vec = self._weighted_avg_vector(lemmas).reshape(1, -1)
        w2v_vec_scaled = self.scaler.transform(w2v_vec)
        mlp_pred = int(self.mlp_model.predict(w2v_vec_scaled)[0])
        mlp_proba = self.mlp_model.predict_proba(w2v_vec_scaled)[0]
        mlp_confidence = float(mlp_proba[mlp_pred])

        known_w2v_tokens = [t for t in lemmas if t in self.w2v.wv]

        return {
            "stages": {
                "raw": raw_text,
                "lowercased": lowered,
                "punctuation_stripped": no_punct.strip(),
                "tokens": tokens_alpha,
                "stopwords_removed": tokens_no_stop,
                "lemmatized": lemmas,
            },
            "representations": {
                "tfidf_top_terms": top_tfidf_terms,
                "word2vec_known_tokens": known_w2v_tokens,
            },
            "predictions": {
                "tfidf_naive_bayes": {
                    "label": "positive" if nb_pred == 1 else "negative",
                    "confidence": round(nb_confidence, 4),
                },
                "word2vec_neural_net": {
                    "label": "positive" if mlp_pred == 1 else "negative",
                    "confidence": round(mlp_confidence, 4),
                },
            },
        }
