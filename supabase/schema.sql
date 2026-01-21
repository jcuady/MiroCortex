-- Enable vector extension
create extension if not exists vector;

-- RESET: Drop old tables to ensure clean slate for Second Brain upgrade
drop table if exists self_documents cascade;
drop table if exists document_chunks cascade;
drop table if exists documents cascade;
drop table if exists memory cascade;
-- We keep 'messages' if it exists, or recreate it to ensure it matches new schema
drop table if exists messages cascade;

-- 1. Documents (File Metadata)
create table documents (
  id uuid default gen_random_uuid() primary key,
  title text not null,
  type text not null, -- 'pdf', 'text', 'image'
  created_at timestamptz default now(),
  metadata jsonb -- For future flexibility (tags, original_size, etc)
);

-- 2. Document Chunks (Vector Store)
create table document_chunks (
  id uuid default gen_random_uuid() primary key,
  document_id uuid references documents(id) on delete cascade,
  content text not null,
  chunk_index int,
  embedding vector(768), -- Google text-embedding-004
  metadata jsonb -- For focus mode filtering (e.g. {'category': 'projects'})
);

-- 3. Memory (Long-term Context Searchable)
create table memory (
  id uuid default gen_random_uuid() primary key,
  role text not null, -- 'user' or 'assistant'
  content text not null,
  embedding vector(768),
  created_at timestamptz default now(),
  metadata jsonb
);

-- 4. Messages (Chat Log Display)
create table messages (
  id uuid default gen_random_uuid() primary key,
  role text not null,
  content text not null,
  attachment text,
  attachment_type text,
  created_at timestamptz default now()
);

-- RLS Policies (Allow public access for MVP)
alter table documents enable row level security;
alter table document_chunks enable row level security;
alter table memory enable row level security;
alter table messages enable row level security;

create policy "Public access documents" on documents for all to anon using (true);
create policy "Public access chunks" on document_chunks for all to anon using (true);
create policy "Public access memory" on memory for all to anon using (true);
create policy "Public access messages" on messages for all to anon using (true);

-- Functions

-- Search Chunks (Granular RAG)
create or replace function match_document_chunks (
  query_embedding vector(768),
  match_threshold float,
  match_count int,
  filter jsonb default '{}'
)
returns table (
  id uuid,
  document_id uuid,
  content text,
  similarity float,
  document_title text
)
language plpgsql
as $$
begin
  return query
  select
    document_chunks.id,
    document_chunks.document_id,
    document_chunks.content,
    1 - (document_chunks.embedding <=> query_embedding) as similarity,
    documents.title as document_title
  from document_chunks
  join documents on documents.id = document_chunks.document_id
  where 1 - (document_chunks.embedding <=> query_embedding) > match_threshold
  -- Check if chunk metadata contains the filter (superset)
  and document_chunks.metadata @> filter
  order by document_chunks.embedding <=> query_embedding
  limit match_count;
end;
$$;

-- Search Memory (Context RAG)
create or replace function match_memory (
  query_embedding vector(768),
  match_threshold float,
  match_count int
)
returns table (
  id uuid,
  role text,
  content text,
  similarity float,
  created_at timestamptz
)
language plpgsql
as $$
begin
  return query
  select
    memory.id,
    memory.role,
    memory.content,
    1 - (memory.embedding <=> query_embedding) as similarity,
    memory.created_at
  from memory
  where 1 - (memory.embedding <=> query_embedding) > match_threshold
  order by memory.embedding <=> query_embedding
  limit match_count;
end;
$$;
