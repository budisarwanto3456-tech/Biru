CREATE TABLE IF NOT EXISTS biru_workspaces (
  owner_id text PRIMARY KEY CHECK (length(owner_id) BETWEEN 1 AND 512),
  version bigint NOT NULL DEFAULT 1 CHECK (version > 0),
  payload jsonb NOT NULL CHECK (jsonb_typeof(payload) = 'object'),
  updated_at timestamptz NOT NULL DEFAULT now()
);
