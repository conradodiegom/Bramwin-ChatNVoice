import { Database } from "bun:sqlite";
import type { ChatMessage } from "../../shared/types";

const db = new Database("chat.sqlite", { create: true });

db.run(`
  CREATE TABLE IF NOT EXISTS messages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    author TEXT NOT NULL,
    content TEXT NOT NULL,
    created_at TEXT NOT NULL
  )
`);

const selectRecentStmt = db.query<ChatMessage, [number]>(`
  SELECT id, author, content, created_at AS createdAt
  FROM (
    SELECT id, author, content, created_at
    FROM messages
    ORDER BY id DESC
    LIMIT ?
  )
  ORDER BY id ASC
`);

const insertMessageStmt = db.query<
  ChatMessage,
  [string, string, string]
>(`
  INSERT INTO messages (author, content, created_at)
  VALUES (?, ?, ?)
  RETURNING id, author, content, created_at AS createdAt
`);

export function getRecentMessages(limit = 50): ChatMessage[] {
  return selectRecentStmt.all(limit);
}

export function saveMessage(author: string, content: string): ChatMessage {
  const createdAt = new Date().toISOString();
  const row = insertMessageStmt.get(author, content, createdAt);
  if (!row) {
    throw new Error("Falha ao salvar mensagem no SQLite.");
  }
  return row;
}
