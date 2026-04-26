ALTER TABLE rag_config
    ADD COLUMN IF NOT EXISTS min_chunk_size INTEGER NOT NULL DEFAULT 225 CHECK (min_chunk_size > 0),
    ADD COLUMN IF NOT EXISTS chunk_similarity_threshold DOUBLE PRECISION NOT NULL DEFAULT 0.7 CHECK (chunk_similarity_threshold >= 0 AND chunk_similarity_threshold <= 1),
    ADD COLUMN IF NOT EXISTS fixed_chunk_size INTEGER NOT NULL DEFAULT 900 CHECK (fixed_chunk_size > 0),
    ADD COLUMN IF NOT EXISTS fixed_chunk_overlap INTEGER NOT NULL DEFAULT 120 CHECK (fixed_chunk_overlap >= 0),
    ADD COLUMN IF NOT EXISTS fixed_similarity_threshold DOUBLE PRECISION NOT NULL DEFAULT 0.7 CHECK (fixed_similarity_threshold >= 0 AND fixed_similarity_threshold <= 1),
    ADD COLUMN IF NOT EXISTS semantic_min_chunk_size INTEGER NOT NULL DEFAULT 225 CHECK (semantic_min_chunk_size > 0),
    ADD COLUMN IF NOT EXISTS semantic_max_chunk_size INTEGER NOT NULL DEFAULT 900 CHECK (semantic_max_chunk_size > 0),
    ADD COLUMN IF NOT EXISTS semantic_overlap INTEGER NOT NULL DEFAULT 2 CHECK (semantic_overlap >= 0),
    ADD COLUMN IF NOT EXISTS semantic_similarity_threshold DOUBLE PRECISION NOT NULL DEFAULT 0.7 CHECK (semantic_similarity_threshold >= 0 AND semantic_similarity_threshold <= 1),
    ADD COLUMN IF NOT EXISTS hybrid_min_chunk_size INTEGER NOT NULL DEFAULT 225 CHECK (hybrid_min_chunk_size > 0),
    ADD COLUMN IF NOT EXISTS hybrid_max_chunk_size INTEGER NOT NULL DEFAULT 900 CHECK (hybrid_max_chunk_size > 0),
    ADD COLUMN IF NOT EXISTS hybrid_overlap INTEGER NOT NULL DEFAULT 2 CHECK (hybrid_overlap >= 0),
    ADD COLUMN IF NOT EXISTS hybrid_similarity_threshold DOUBLE PRECISION NOT NULL DEFAULT 0.7 CHECK (hybrid_similarity_threshold >= 0 AND hybrid_similarity_threshold <= 1),
    ADD COLUMN IF NOT EXISTS embedding_dimensions INTEGER NOT NULL DEFAULT 1024 CHECK (embedding_dimensions > 0),
    ADD COLUMN IF NOT EXISTS retrieval_similarity_threshold DOUBLE PRECISION NOT NULL DEFAULT 0.7 CHECK (retrieval_similarity_threshold >= 0 AND retrieval_similarity_threshold <= 1),
    ADD COLUMN IF NOT EXISTS enable_cross_encoder_reranking BOOLEAN NOT NULL DEFAULT FALSE;

UPDATE rag_config
SET min_chunk_size = GREATEST(1, FLOOR(chunk_size * 0.25)::INTEGER),
    chunk_similarity_threshold = similarity_threshold,
    fixed_chunk_size = chunk_size,
    fixed_chunk_overlap = chunk_overlap,
    fixed_similarity_threshold = similarity_threshold,
    semantic_min_chunk_size = GREATEST(1, FLOOR(chunk_size * 0.25)::INTEGER),
    semantic_max_chunk_size = chunk_size,
    semantic_overlap = 2,
    semantic_similarity_threshold = similarity_threshold,
    hybrid_min_chunk_size = GREATEST(1, FLOOR(chunk_size * 0.25)::INTEGER),
    hybrid_max_chunk_size = chunk_size,
    hybrid_overlap = 2,
    hybrid_similarity_threshold = similarity_threshold,
    retrieval_similarity_threshold = similarity_threshold,
    updated_at = now();

UPDATE rag_config
SET chunker = 'fixed-size'
WHERE chunker = 'fixed';
