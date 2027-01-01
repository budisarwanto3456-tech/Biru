BEGIN;
ALTER TABLE biru_users ADD COLUMN IF NOT EXISTS email_verified_at timestamptz;
CREATE TABLE IF NOT EXISTS biru_email_challenges (
 id uuid PRIMARY KEY,
 email text NOT NULL,
 purpose text NOT NULL CHECK(purpose IN ('register','verify','reset')),
 code_hash text NOT NULL CHECK(length(code_hash)=64),
 password_hash text,
 expires_at timestamptz NOT NULL,
 attempts integer NOT NULL DEFAULT 0,
 created_at timestamptz NOT NULL DEFAULT now(),
 UNIQUE(email,purpose)
);
CREATE INDEX IF NOT EXISTS biru_email_challenges_expiry_idx ON biru_email_challenges(expires_at);
COMMIT;
