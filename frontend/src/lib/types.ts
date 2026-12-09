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
