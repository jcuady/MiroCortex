-- ==========================================
-- VRAIN: Final Database Setup (Complete)
-- ==========================================

-- 1. EXTENSIONS
create extension if not exists vector;

-- 2. CLEANUP (Drop existing tables to ensure clean slate)
-- Use CASCADE to remove dependent foreign keys and triggers automatically
drop table if exists public.mid_journey_images cascade; -- Legacy if exists
drop table if exists public.profiles cascade;
drop table if exists public.messages cascade;
drop table if exists public.memory cascade;
drop table if exists public.document_chunks cascade;
drop table if exists public.documents cascade;

-- Drop existing functions/triggers to avoid conflicts
drop function if exists public.handle_new_user() cascade;
drop function if exists public.match_document_chunks cascade;
drop function if exists public.match_memory cascade;

-- 3. TABLES

-- A. PROFILES (Public User Data)
-- Syncs with auth.users to allow public visibility of user details
create table public.profiles (
  id uuid not null references auth.users(id) on delete cascade primary key,
  email text,
  first_name text,
  last_name text,
  role text default 'user',
  created_at timestamptz default now()
);

-- B. DOCUMENTS (File Metadata)
create table public.documents (
  id uuid default gen_random_uuid() primary key,
  user_id uuid default auth.uid() not null,
  title text not null,
  type text not null, -- 'pdf', 'docx', 'csv', 'txt', 'image'
  created_at timestamptz default now(),
  metadata jsonb
);

-- C. DOCUMENT CHUNKS (Vector Store)
create table public.document_chunks (
  id uuid default gen_random_uuid() primary key,
  user_id uuid default auth.uid() not null,
  document_id uuid references public.documents(id) on delete cascade,
  content text not null,
  chunk_index int,
  embedding vector(768), -- Google text-embedding-004 dimensions
  metadata jsonb
);

-- D. MEMORY (Long-term Context)
create table public.memory (
  id uuid default gen_random_uuid() primary key,
  user_id uuid default auth.uid() not null,
  role text not null, -- 'user', 'assistant'
  content text not null,
  embedding vector(768),
  created_at timestamptz default now(),
  metadata jsonb
);

-- E. MESSAGES (Chat History)
create table public.messages (
  id uuid default gen_random_uuid() primary key,
  user_id uuid default auth.uid() not null,
  role text not null,
  content text not null,
  attachment text,
  attachment_type text,
  created_at timestamptz default now()
);

-- 4. ROW LEVEL SECURITY (RLS)

-- Enable RLS on all tables
alter table public.profiles enable row level security;
alter table public.documents enable row level security;
alter table public.document_chunks enable row level security;
alter table public.memory enable row level security;
alter table public.messages enable row level security;

-- PROFILES Policies
create policy "Public profiles are viewable by everyone" on public.profiles
  for select using (true);

create policy "Users can insert their own profile" on public.profiles
  for insert with check (auth.uid() = id);

create policy "Users can update own profile" on public.profiles
  for update using (auth.uid() = id);

-- DOCUMENTS Policies
create policy "Users can CRUD their own documents" on public.documents
  for all using (auth.uid() = user_id);

-- CHUNKS Policies
create policy "Users can CRUD their own chunks" on public.document_chunks
  for all using (auth.uid() = user_id);

-- MEMORY Policies
create policy "Users can CRUD their own memory" on public.memory
  for all using (auth.uid() = user_id);

-- MESSAGES Policies
create policy "Users can CRUD their own messages" on public.messages
  for all using (auth.uid() = user_id);

-- 5. AUTOMATION (Triggers & Functions)

-- User Sync Function (auth.users -> public.profiles)
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, email, first_name, last_name, role)
  values (
    new.id,
    new.email,
    new.raw_user_meta_data->>'first_name',
    new.raw_user_meta_data->>'last_name',
    coalesce(new.raw_user_meta_data->>'role', 'user')
  );
  return new;
end;
$$ language plpgsql security definer;

-- Trigger to call the function on new user creation
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- 6. VECTOR SEARCH FUNCTIONS

-- Search Chunks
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

-- Search Memory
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
