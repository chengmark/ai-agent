DROP TABLE IF EXISTS rag_chunks;
DROP TABLE IF EXISTS rag_indexing_jobs;
DROP TABLE IF EXISTS rag_documents;
DROP TABLE IF EXISTS rag_config;

CREATE TABLE rag_config (
    id BOOLEAN PRIMARY KEY DEFAULT TRUE CHECK (id),
    chunker TEXT NOT NULL DEFAULT 'semantic',
    chunk_size INTEGER NOT NULL DEFAULT 900 CHECK (chunk_size > 0),
    min_chunk_size INTEGER NOT NULL DEFAULT 225 CHECK (min_chunk_size > 0),
    chunk_overlap INTEGER NOT NULL DEFAULT 120 CHECK (chunk_overlap >= 0),
    chunk_similarity_threshold DOUBLE PRECISION NOT NULL DEFAULT 0.7 CHECK (chunk_similarity_threshold >= 0 AND chunk_similarity_threshold <= 1),
    fixed_chunk_size INTEGER NOT NULL DEFAULT 900 CHECK (fixed_chunk_size > 0),
    fixed_chunk_overlap INTEGER NOT NULL DEFAULT 120 CHECK (fixed_chunk_overlap >= 0),
    fixed_similarity_threshold DOUBLE PRECISION NOT NULL DEFAULT 0.7 CHECK (fixed_similarity_threshold >= 0 AND fixed_similarity_threshold <= 1),
    semantic_min_chunk_size INTEGER NOT NULL DEFAULT 225 CHECK (semantic_min_chunk_size > 0),
    semantic_max_chunk_size INTEGER NOT NULL DEFAULT 900 CHECK (semantic_max_chunk_size > 0),
    semantic_overlap INTEGER NOT NULL DEFAULT 2 CHECK (semantic_overlap >= 0),
    semantic_similarity_threshold DOUBLE PRECISION NOT NULL DEFAULT 0.7 CHECK (semantic_similarity_threshold >= 0 AND semantic_similarity_threshold <= 1),
    hybrid_min_chunk_size INTEGER NOT NULL DEFAULT 225 CHECK (hybrid_min_chunk_size > 0),
    hybrid_max_chunk_size INTEGER NOT NULL DEFAULT 900 CHECK (hybrid_max_chunk_size > 0),
    hybrid_overlap INTEGER NOT NULL DEFAULT 2 CHECK (hybrid_overlap >= 0),
    hybrid_similarity_threshold DOUBLE PRECISION NOT NULL DEFAULT 0.7 CHECK (hybrid_similarity_threshold >= 0 AND hybrid_similarity_threshold <= 1),
    embedder TEXT NOT NULL DEFAULT 'Xenova/bge-large-en-v1.5',
    embedding_dimensions INTEGER NOT NULL DEFAULT 1024 CHECK (embedding_dimensions > 0),
    top_k INTEGER NOT NULL DEFAULT 5 CHECK (top_k > 0),
    similarity_threshold DOUBLE PRECISION NOT NULL DEFAULT 0.7 CHECK (similarity_threshold >= 0 AND similarity_threshold <= 1),
    retrieval_similarity_threshold DOUBLE PRECISION NOT NULL DEFAULT 0.7 CHECK (retrieval_similarity_threshold >= 0 AND retrieval_similarity_threshold <= 1),
    enable_cross_encoder_reranking BOOLEAN NOT NULL DEFAULT FALSE,
    pinecone_namespace TEXT NOT NULL DEFAULT 'docs',
    pinecone_host_configured BOOLEAN NOT NULL DEFAULT FALSE,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE rag_documents (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    kind TEXT NOT NULL,
    source_type TEXT NOT NULL,
    source_uri TEXT,
    object_key TEXT NOT NULL,
    content_type TEXT NOT NULL,
    size_bytes BIGINT NOT NULL,
    token_count INTEGER NOT NULL,
    chunk_count INTEGER NOT NULL DEFAULT 0,
    status TEXT NOT NULL DEFAULT 'indexed',
    error_message TEXT,
    metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE rag_chunks (
    id TEXT PRIMARY KEY,
    document_id TEXT NOT NULL REFERENCES rag_documents(id) ON DELETE CASCADE,
    ordinal INTEGER NOT NULL,
    content TEXT NOT NULL,
    token_count INTEGER NOT NULL,
    embedding_id TEXT NOT NULL UNIQUE,
    metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (document_id, ordinal)
);

CREATE TABLE rag_indexing_jobs (
    id TEXT PRIMARY KEY,
    document_id TEXT REFERENCES rag_documents(id) ON DELETE SET NULL,
    name TEXT NOT NULL,
    kind TEXT NOT NULL,
    source_type TEXT NOT NULL,
    source_uri TEXT,
    object_key TEXT NOT NULL,
    content_type TEXT NOT NULL,
    size_bytes BIGINT NOT NULL,
    status TEXT NOT NULL DEFAULT 'queued',
    error_message TEXT,
    metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    completed_at TIMESTAMPTZ
);

CREATE INDEX idx_rag_documents_updated_at ON rag_documents(updated_at DESC);
CREATE INDEX idx_rag_chunks_document ON rag_chunks(document_id);
CREATE INDEX idx_rag_indexing_jobs_status ON rag_indexing_jobs(status);
CREATE INDEX idx_rag_indexing_jobs_created_at ON rag_indexing_jobs(created_at DESC);

INSERT INTO rag_config (id)
VALUES (TRUE)
ON CONFLICT (id) DO NOTHING;
