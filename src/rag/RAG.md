# RAG
RAG modules stores documents of below types:
- usually not easily searchable on the internet
- constantly retrieval declarative knowledge

## Features
- loading
    - load different types of common docs (txt, md, pdf, etc.)
- chunking
    - fixed size
    - semantic (default) using huggingface/transformers
- indexing
    - calculate embeddings on the chunks
    - save chunks to Pinecone, referencing to original doc in docId
    - save document path and the meta data in SQL DB from encore
    - save the document itself in object storage from encore
- retrieval
    - rephrase on the query
    - natural language query on relevant chunks
- configurables
    - expose configurable options (e.g., top-k, similarity threshold)
    - allow user to config those options and store it locally
    - next time do chunking / indexing / retrieval can read these configs

### tech stack
- Encore
- Pinecone
- huggingface transformers

### APIs
POST /indexing
- input: upload a document for indexing
- input validation: check allowed extension, check files exists, etc.
- process: upload the document to object storage, store in DB a job record, publish a message to trigger job to process the indexing
- output: jobId of the indexing job

GET /indexing/jobs/{jobId}
- input: url param jobId
- process: find job status in DB
- output: return the job status




