import { pool } from './pool';
import type { Note, NoteChunk } from '../types';

interface NoteRow {
  id: string;
  title: string;
  content: string;
  tags: string[];
  created_at: string;
  updated_at: string;
}

interface ChunkRow {
  id: string;
  note_id: string;
  chunk_index: number;
  content: string;
  token_count: number;
}

function mapNoteRow(row: NoteRow): Note {
  return {
    id: row.id,
    title: row.title,
    content: row.content,
    tags: row.tags,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapChunkRow(row: ChunkRow): NoteChunk {
  return {
    id: row.id,
    noteId: row.note_id,
    chunkIndex: row.chunk_index,
    content: row.content,
    tokenCount: row.token_count,
  };
}

export async function insertNote(title: string, content: string, tags: string[]): Promise<Note> {
  const result = await pool.query<NoteRow>(
    `INSERT INTO notes (title, content, tags) VALUES ($1, $2, $3) RETURNING *`,
    [title, content, tags]
  );
  return mapNoteRow(result.rows[0]);
}

export async function getAllNotes(): Promise<Note[]> {
  const result = await pool.query<NoteRow>(`SELECT * FROM notes ORDER BY created_at ASC`);
  return result.rows.map(mapNoteRow);
}

export async function getNoteById(id: string): Promise<Note | null> {
  const result = await pool.query<NoteRow>(`SELECT * FROM notes WHERE id = $1`, [id]);
  return result.rows[0] ? mapNoteRow(result.rows[0]) : null;
}

export async function deleteAllNotes(): Promise<void> {
  await pool.query(`TRUNCATE notes CASCADE`);
}

export async function insertChunks(
  chunks: Array<{ noteId: string; chunkIndex: number; content: string; tokenCount: number }>
): Promise<NoteChunk[]> {
  if (chunks.length === 0) return [];

  const values: string[] = [];
  const params: unknown[] = [];
  chunks.forEach((c, i) => {
    const base = i * 4;
    values.push(`($${base + 1}, $${base + 2}, $${base + 3}, $${base + 4})`);
    params.push(c.noteId, c.chunkIndex, c.content, c.tokenCount);
  });

  const result = await pool.query<ChunkRow>(
    `INSERT INTO note_chunks (note_id, chunk_index, content, token_count)
     VALUES ${values.join(', ')}
     RETURNING *`,
    params
  );
  return result.rows.map(mapChunkRow);
}

export async function getAllChunksWithNoteMeta(): Promise<
  Array<NoteChunk & { noteTitle: string; noteTags: string[] }>
> {
  const result = await pool.query<ChunkRow & { note_title: string; note_tags: string[] }>(
    `SELECT nc.*, n.title AS note_title, n.tags AS note_tags
     FROM note_chunks nc
     JOIN notes n ON n.id = nc.note_id
     ORDER BY nc.note_id, nc.chunk_index`
  );
  return result.rows.map((row) => ({
    ...mapChunkRow(row),
    noteTitle: row.note_title,
    noteTags: row.note_tags,
  }));
}

export async function getChunksByIds(
  chunkIds: string[]
): Promise<Array<NoteChunk & { noteTitle: string; noteTags: string[] }>> {
  if (chunkIds.length === 0) return [];
  const result = await pool.query<ChunkRow & { note_title: string; note_tags: string[] }>(
    `SELECT nc.*, n.title AS note_title, n.tags AS note_tags
     FROM note_chunks nc
     JOIN notes n ON n.id = nc.note_id
     WHERE nc.id = ANY($1::uuid[])`,
    [chunkIds]
  );
  return result.rows.map((row) => ({
    ...mapChunkRow(row),
    noteTitle: row.note_title,
    noteTags: row.note_tags,
  }));
}

export async function deleteAllChunks(): Promise<void> {
  await pool.query(`TRUNCATE note_chunks`);
}
