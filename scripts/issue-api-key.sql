-- Issue an API key for the scraper.
--
-- Usage:
-- 1. Generate a random key locally:
--      openssl rand -hex 32
-- 2. Hash it (you'll store the hash, share the plaintext once):
--      echo -n "<paste-key>" | shasum -a 256
-- 3. Run this in the Supabase SQL editor with the hash + a name:
--      insert into api_keys (key_hash, name) values ('<paste-hash>', 'claude-code-scraper');
-- 4. Set AEROCAV_API_KEY=<plaintext> on the machine that runs the scraper.

-- Inspect existing keys (hashes only)
select id, name, created_at, last_used_at, revoked_at from api_keys order by created_at desc;

-- Revoke a compromised key
-- update api_keys set revoked_at = now() where id = '<uuid>';
