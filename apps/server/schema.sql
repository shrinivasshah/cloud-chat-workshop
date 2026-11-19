CREATE TABLE IF NOT EXISTS messages (
  id uuid PRIMARY KEY,
  room varchar(40) NOT NULL,
  author varchar(40) NOT NULL,
  text text NOT NULL CHECK (char_length(text) BETWEEN 1 AND 2000),
  created_at timestamptz NOT NULL
);
CREATE INDEX IF NOT EXISTS messages_room_time ON messages (room, created_at DESC, id);
CREATE TABLE IF NOT EXISTS outbox (
  id uuid PRIMARY KEY REFERENCES messages(id),
  event jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  published boolean NOT NULL DEFAULT false
);
CREATE INDEX IF NOT EXISTS outbox_pending ON outbox (created_at) WHERE published = false;
