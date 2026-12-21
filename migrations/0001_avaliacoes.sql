CREATE TABLE IF NOT EXISTS avaliacoes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  receita TEXT NOT NULL,
  autor TEXT NOT NULL,
  nome TEXT NOT NULL CHECK (length(nome) BETWEEN 1 AND 60),
  nota INTEGER NOT NULL CHECK (nota BETWEEN 1 AND 5),
  comentario TEXT NOT NULL CHECK (length(comentario) <= 1500),
  data TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  UNIQUE (receita, autor)
) STRICT;

CREATE INDEX IF NOT EXISTS avaliacoes_recentes ON avaliacoes (receita, id DESC);
