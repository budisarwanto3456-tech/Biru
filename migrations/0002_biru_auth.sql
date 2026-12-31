BEGIN;
CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE TABLE IF NOT EXISTS biru_users (
 id uuid PRIMARY KEY,
 email text UNIQUE NOT NULL CHECK (email=lower(email) AND length(email)<=254),
 password_hash text NOT NULL CHECK (length(password_hash)=60),
 created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS biru_sessions (
 token_hash text PRIMARY KEY CHECK (length(token_hash)=64),
 user_id uuid NOT NULL REFERENCES biru_users(id) ON DELETE CASCADE,
 expires_at timestamptz NOT NULL
);
CREATE INDEX IF NOT EXISTS biru_sessions_user_idx ON biru_sessions(user_id);
CREATE INDEX IF NOT EXISTS biru_sessions_expiry_idx ON biru_sessions(expires_at);
CREATE TABLE IF NOT EXISTS biru_auth_limits (
 key text PRIMARY KEY,
 window_start timestamptz NOT NULL,
 attempts integer NOT NULL CHECK (attempts>0)
);
COMMIT;
