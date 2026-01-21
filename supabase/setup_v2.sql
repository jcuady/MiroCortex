-- Enable vector extension
create extension if not exists vector;

-- RESET: Drop old tables to ensure clean slate
drop table if exists self_documents cascade;
drop table if exists document_chunks cascade;
drop table if exists documents cascade;
drop table if exists memory cascade;
drop table if exists messages cascade;

-- 1. Documents (File Metadata)
create table documents (
  id uuid default gen_random_uuid() primary key,
  user_id uuid default auth.uid() not null,
  title text not null,
  type text not null,
  created_at timestamptz default now(),
  metadata jsonb
);

-- 2. Document Chunks (Vector Store)
create table document_chunks (
  id uuid default gen_random_uuid() primary key,
  user_id uuid default auth.uid() not null,
  document_id uuid references documents(id) on delete cascade,
  content text not null,
  chunk_index int,
  embedding vector(768), 
  metadata jsonb
);

-- 3. Memory (Long-term Context)
create table memory (
  id uuid default gen_random_uuid() primary key,
  user_id uuid default auth.uid() not null,
  role text not null,
  content text not null,
  embedding vector(768),
  created_at timestamptz default now(),
  metadata jsonb
);

-- 4. Messages (Chat History)
create table messages (
  id uuid default gen_random_uuid() primary key,
  user_id uuid default auth.uid() not null,
  role text not null,
  content text not null,
  attachment text,
  attachment_type text,
  created_at timestamptz default now()
);

-- RLS Policies (STRICT ISOLATION)
alter table documents enable row level security;
alter table document_chunks enable row level security;
alter table memory enable row level security;
alter table messages enable row level security;

-- Documents Policies
create policy "Users can ALL their own documents" on documents
  for all using (auth.uid() = user_id);

-- Chunks Policies
create policy "Users can ALL their own chunks" on document_chunks
  for all using (auth.uid() = user_id);

-- Memory Policies
create policy "Users can ALL their own memory" on memory
  for all using (auth.uid() = user_id);

-- Messages Policies
create policy "Users can ALL their own messages" on messages
  for all using (auth.uid() = user_id);

-- Functions

-- Search Chunks (Secure)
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
  where 
    document_chunks.user_id = auth.uid() -- SECURITY: Only search own chunks
    and 1 - (document_chunks.embedding <=> query_embedding) > match_threshold
    and document_chunks.metadata @> filter
  order by document_chunks.embedding <=> query_embedding
  limit match_count;
end;
$$;

-- Search Memory (Secure)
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
  where 
    memory.user_id = auth.uid() -- SECURITY: Only search own memory
    and 1 - (memory.embedding <=> query_embedding) > match_threshold
  order by memory.embedding <=> query_embedding
  limit match_count;
end;
$$;
