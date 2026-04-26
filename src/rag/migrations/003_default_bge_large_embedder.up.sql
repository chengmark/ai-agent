UPDATE rag_config
SET embedder = 'Xenova/bge-large-en-v1.5',
    updated_at = now()
WHERE embedder = 'Xenova/multilingual-e5-large';
