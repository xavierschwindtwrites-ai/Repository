//! Embedding model for text vectorization
//!
//! Uses a local embedding model for generating vector representations
//! of text for RAG retrieval. All processing is local.

use crate::{Result, SovereignError};

/// Embedding model for text vectorization
pub struct EmbeddingModel {
    /// Embedding dimension
    dimension: usize,
    // In production: actual model handle
    // model: candle_transformers::models::bert::BertModel,
}

impl EmbeddingModel {
    /// Create a new embedding model
    pub fn new() -> Result<Self> {
        tracing::info!("Initializing embedding model");

        // In production, load the actual model:
        // let config = candle_transformers::models::bert::Config::default();
        // let model = BertModel::load(vb, &config)?;

        Ok(Self {
            dimension: 768, // Standard BERT dimension
        })
    }

    /// Generate embedding for text
    pub fn embed(&self, text: &str) -> Result<Vec<f32>> {
        // In production, run actual inference:
        // let tokens = self.tokenizer.encode(text)?;
        // let embeddings = self.model.forward(&tokens)?;
        // return mean pooling of embeddings

        // For MVP scaffolding, return a deterministic placeholder embedding
        // based on the text hash (for consistent testing)
        let hash = self.simple_hash(text);
        let embedding: Vec<f32> = (0..self.dimension)
            .map(|i| {
                let seed = hash.wrapping_add(i as u64);
                ((seed % 1000) as f32 / 1000.0) - 0.5
            })
            .collect();

        Ok(embedding)
    }

    /// Batch embedding for multiple texts
    pub fn embed_batch(&self, texts: &[&str]) -> Result<Vec<Vec<f32>>> {
        texts.iter().map(|t| self.embed(t)).collect()
    }

    /// Get embedding dimension
    pub fn dimension(&self) -> usize {
        self.dimension
    }

    /// Simple hash function for placeholder embeddings
    fn simple_hash(&self, text: &str) -> u64 {
        let mut hash: u64 = 5381;
        for byte in text.bytes() {
            hash = hash.wrapping_mul(33).wrapping_add(byte as u64);
        }
        hash
    }
}

/// Cosine similarity between two embeddings
pub fn cosine_similarity(a: &[f32], b: &[f32]) -> f32 {
    if a.len() != b.len() {
        return 0.0;
    }

    let dot: f32 = a.iter().zip(b.iter()).map(|(x, y)| x * y).sum();
    let norm_a: f32 = a.iter().map(|x| x * x).sum::<f32>().sqrt();
    let norm_b: f32 = b.iter().map(|x| x * x).sum::<f32>().sqrt();

    if norm_a == 0.0 || norm_b == 0.0 {
        return 0.0;
    }

    dot / (norm_a * norm_b)
}

/// Euclidean distance between two embeddings
pub fn euclidean_distance(a: &[f32], b: &[f32]) -> f32 {
    if a.len() != b.len() {
        return f32::MAX;
    }

    a.iter()
        .zip(b.iter())
        .map(|(x, y)| (x - y).powi(2))
        .sum::<f32>()
        .sqrt()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_cosine_similarity() {
        let a = vec![1.0, 0.0, 0.0];
        let b = vec![1.0, 0.0, 0.0];
        assert!((cosine_similarity(&a, &b) - 1.0).abs() < 1e-6);

        let c = vec![0.0, 1.0, 0.0];
        assert!((cosine_similarity(&a, &c)).abs() < 1e-6);
    }

    #[test]
    fn test_embedding_determinism() {
        let model = EmbeddingModel::new().unwrap();
        let text = "test financial query";
        let emb1 = model.embed(text).unwrap();
        let emb2 = model.embed(text).unwrap();
        assert_eq!(emb1, emb2);
    }
}
