-- Flashcards table for AI-generated and custom flashcards
create table if not exists flashcards (
  id uuid default gen_random_uuid() primary key,
  user_id uuid not null,
  document_id uuid references documents(id) on delete cascade, -- null for custom cards
  question text not null,
  answer text not null,
  difficulty int default 2 check (difficulty between 1 and 3), -- 1=easy, 2=medium, 3=hard
  last_reviewed timestamptz,
  review_count int default 0,
  created_at timestamptz default now()
);

-- RLS Policies
alter table flashcards enable row level security;

-- Users can only see their own flashcards
create policy "Users can view own flashcards" 
  on flashcards for select 
  using (auth.uid() = user_id);

-- Users can insert their own flashcards
create policy "Users can insert own flashcards" 
  on flashcards for insert 
  with check (auth.uid() = user_id);

-- Users can update their own flashcards
create policy "Users can update own flashcards" 
  on flashcards for update 
  using (auth.uid() = user_id);

-- Users can delete their own flashcards
create policy "Users can delete own flashcards" 
  on flashcards for delete 
  using (auth.uid() = user_id);

-- Index for faster lookups
create index if not exists flashcards_user_id_idx on flashcards(user_id);
create index if not exists flashcards_document_id_idx on flashcards(document_id);
