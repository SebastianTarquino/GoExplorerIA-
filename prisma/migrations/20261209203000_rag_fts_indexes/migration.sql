-- Habilitar extensión pg_trgm para similitud léxica / tolerancia a errores tipográficos
CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- Columna generada tsvector en español para búsqueda de texto completo (RAG)
ALTER TABLE "document_chunks"
  ADD COLUMN IF NOT EXISTS "tsv" tsvector
  GENERATED ALWAYS AS (to_tsvector('spanish', "content")) STORED;

-- Índice GIN sobre tsvector
CREATE INDEX IF NOT EXISTS "document_chunks_tsv_gin_idx"
  ON "document_chunks" USING GIN ("tsv");

-- Índice GIN trigram sobre el contenido
CREATE INDEX IF NOT EXISTS "document_chunks_content_trgm_idx"
  ON "document_chunks" USING GIN ("content" gin_trgm_ops);
