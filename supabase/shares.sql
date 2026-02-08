-- ============================================================================
-- VrainAI Sharing System Schema
-- ============================================================================
-- Enables sharing documents and conversations via unique links
-- Run this in Supabase SQL Editor to set up sharing functionality

-- 1. Create shares table
CREATE TABLE IF NOT EXISTS shares (
    id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
    owner_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    resource_type text NOT NULL CHECK (resource_type IN ('document', 'conversation')),
    resource_id uuid NOT NULL,
    share_token text UNIQUE NOT NULL,
    title text,
    permission text DEFAULT 'view' CHECK (permission IN ('view', 'comment', 'edit')),
    is_active boolean DEFAULT true,
    view_count integer DEFAULT 0,
    expires_at timestamptz,
    created_at timestamptz DEFAULT now(),
    updated_at timestamptz DEFAULT now()
);

-- 2. Create index for fast token lookups
CREATE INDEX IF NOT EXISTS idx_shares_token ON shares(share_token);
CREATE INDEX IF NOT EXISTS idx_shares_owner ON shares(owner_id);
CREATE INDEX IF NOT EXISTS idx_shares_resource ON shares(resource_type, resource_id);

-- 3. Row Level Security
ALTER TABLE shares ENABLE ROW LEVEL SECURITY;

-- Policy: Owners can manage their own shares
DROP POLICY IF EXISTS "Users can view own shares" ON shares;
CREATE POLICY "Users can view own shares" ON shares
    FOR SELECT USING (auth.uid() = owner_id);

DROP POLICY IF EXISTS "Users can create shares" ON shares;
CREATE POLICY "Users can create shares" ON shares
    FOR INSERT WITH CHECK (auth.uid() = owner_id);

DROP POLICY IF EXISTS "Users can update own shares" ON shares;
CREATE POLICY "Users can update own shares" ON shares
    FOR UPDATE USING (auth.uid() = owner_id);

DROP POLICY IF EXISTS "Users can delete own shares" ON shares;
CREATE POLICY "Users can delete own shares" ON shares
    FOR DELETE USING (auth.uid() = owner_id);

-- Policy: Anyone can read shares by token (for public access)
DROP POLICY IF EXISTS "Anyone can view shares by token" ON shares;
CREATE POLICY "Anyone can view shares by token" ON shares
    FOR SELECT USING (
        is_active = true 
        AND (expires_at IS NULL OR expires_at > now())
    );

-- 4. Function to generate short unique tokens
CREATE OR REPLACE FUNCTION generate_share_token()
RETURNS text AS $$
DECLARE
    chars text := 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    result text := '';
    i integer;
BEGIN
    FOR i IN 1..10 LOOP
        result := result || substr(chars, floor(random() * length(chars) + 1)::integer, 1);
    END LOOP;
    RETURN result;
END;
$$ LANGUAGE plpgsql;

-- 5. Trigger to auto-update updated_at
CREATE OR REPLACE FUNCTION update_shares_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS shares_updated_at ON shares;
CREATE TRIGGER shares_updated_at
    BEFORE UPDATE ON shares
    FOR EACH ROW
    EXECUTE FUNCTION update_shares_updated_at();

-- 6. Function to increment view count (called via RPC)
CREATE OR REPLACE FUNCTION increment_share_view(token text)
RETURNS void AS $$
BEGIN
    UPDATE shares 
    SET view_count = view_count + 1 
    WHERE share_token = token 
    AND is_active = true
    AND (expires_at IS NULL OR expires_at > now());
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================================================
-- Verification: Run after creating the table
-- ============================================================================
-- SELECT * FROM information_schema.tables WHERE table_name = 'shares';
-- SELECT * FROM information_schema.columns WHERE table_name = 'shares';
