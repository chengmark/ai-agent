UPDATE rag_config
SET embedder = 'Xenova/bge-large-en-v1.5',
    updated_at = now()
WHERE embedder = 'Xenova/all-MiniLM-L6-v2';
