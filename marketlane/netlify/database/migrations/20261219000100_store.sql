CREATE TABLE accounts (
 email text PRIMARY KEY, name text NOT NULL, password_hash text NOT NULL,
 failed_attempts integer NOT NULL DEFAULT 0, locked_until bigint NOT NULL DEFAULT 0
);
CREATE TABLE sessions (
 token_hash text PRIMARY KEY, email text NOT NULL REFERENCES accounts(email), expires_at bigint NOT NULL
);
CREATE TABLE orders (
 id text PRIMARY KEY, email text NOT NULL REFERENCES accounts(email), created_at bigint NOT NULL, payload text NOT NULL
);
