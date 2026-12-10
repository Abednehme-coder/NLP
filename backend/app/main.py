import asyncio
import json
import os

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, Field

from .pipeline import SentimentPipeline

app = FastAPI(title="Sentiment Analysis Pipeline API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

pipeline = SentimentPipeline()

STAGE_DELAY_SECONDS = 1.1


class AnalyzeRequest(BaseModel):
    text: str = Field(..., min_length=1, max_length=5000)


@app.get("/health")
def health():
    return {"status": "ok"}


@app.get("/metrics")
def metrics():
    models_dir = os.environ.get("MODELS_DIR", "/app/models")
    with open(os.path.join(models_dir, "metrics.json")) as f:
        return json.load(f)


@app.post("/predict")
def predict(req: AnalyzeRequest):
    return pipeline.analyze(req.text)


def _stream_events(result: dict):
    steps = [
        ("lowercased", {"text": result["stages"]["lowercased"]}),
        ("punctuation_stripped", {"text": result["stages"]["punctuation_stripped"]}),
        ("tokens", {"tokens": result["stages"]["tokens"]}),
        ("stopwords_removed", {"tokens": result["stages"]["stopwords_removed"]}),
        ("lemmatized", {"tokens": result["stages"]["lemmatized"]}),
        ("tfidf_top_terms", {"terms": result["representations"]["tfidf_top_terms"]}),
        ("word2vec_known_tokens", {"tokens": result["representations"]["word2vec_known_tokens"]}),
        ("prediction_tfidf_nb", result["predictions"]["tfidf_naive_bayes"]),
        ("prediction_w2v_mlp", result["predictions"]["word2vec_neural_net"]),
    ]
    return steps


@app.post("/predict/stream")
async def predict_stream(req: AnalyzeRequest):
    result = pipeline.analyze(req.text)
    steps = _stream_events(result)

    async def gen():
        yield json.dumps({"stage": "raw", "text": result["stages"]["raw"]}) + "\n"
        for stage, payload in steps:
            await asyncio.sleep(STAGE_DELAY_SECONDS)
            yield json.dumps({"stage": stage, **payload}) + "\n"
        yield json.dumps({"stage": "done"}) + "\n"

    return StreamingResponse(gen(), media_type="application/x-ndjson")
