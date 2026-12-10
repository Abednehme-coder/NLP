export interface PipelineStages {
  raw: string;
  lowercased: string;
  punctuation_stripped: string;
  tokens: string[];
  stopwords_removed: string[];
  lemmatized: string[];
}

export interface TfidfTerm {
  term: string;
  weight: number;
}

export interface Representations {
  tfidf_top_terms: TfidfTerm[];
  word2vec_known_tokens: string[];
}

export interface ModelPrediction {
  label: 'positive' | 'negative';
  confidence: number;
}

export interface Predictions {
  tfidf_naive_bayes: ModelPrediction;
  word2vec_neural_net: ModelPrediction;
}

export interface AnalyzeResponse {
  stages: PipelineStages;
  representations: Representations;
  predictions: Predictions;
}

export type StreamStageKey =
  | 'raw'
  | 'lowercased'
  | 'punctuation_stripped'
  | 'tokens'
  | 'stopwords_removed'
  | 'lemmatized'
  | 'tfidf_top_terms'
  | 'word2vec_known_tokens'
  | 'prediction_tfidf_nb'
  | 'prediction_w2v_mlp'
  | 'done';

export interface StreamEvent {
  stage: StreamStageKey;
  text?: string;
  tokens?: string[];
  terms?: TfidfTerm[];
  label?: 'positive' | 'negative';
  confidence?: number;
}

export interface LiveResult {
  stages: Partial<PipelineStages>;
  representations: Partial<Representations>;
  predictions: Partial<Predictions>;
}

export const EMPTY_LIVE_RESULT: LiveResult = {
  stages: {},
  representations: {},
  predictions: {},
};

export interface ModelMetrics {
  accuracy: number;
  f1: number;
  cv: { mean_accuracy: number; std_accuracy: number };
  confusion_matrix: [[number, number], [number, number]];
}

export interface MetricsResponse {
  tfidf_nb: ModelMetrics;
  word2vec_mlp: ModelMetrics;
  confusion_matrix_labels: [string, string];
  test_set_size: number;
}
