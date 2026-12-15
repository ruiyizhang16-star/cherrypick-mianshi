-- 参考用：从 src/worker_src.js 的 ensure() 提取（2026-12-15）。
-- Worker 启动时会自动 CREATE TABLE IF NOT EXISTS，线上不需要手动执行。
-- 本地用 wrangler d1 时可执行：npx wrangler d1 execute coach --local --file migrations/0001_schema.sql
CREATE TABLE IF NOT EXISTS codes (code TEXT PRIMARY KEY, kind TEXT, exp INTEGER, cap INTEGER, note TEXT, disabled INTEGER DEFAULT 0, devices TEXT DEFAULT '[]', created INTEGER, days INTEGER, seen TEXT);
CREATE TABLE IF NOT EXISTS usage (code TEXT, month TEXT, turns INTEGER, PRIMARY KEY (code, month));
CREATE TABLE IF NOT EXISTS sessions (id INTEGER PRIMARY KEY AUTOINCREMENT, code TEXT, at INTEGER, data TEXT);
CREATE INDEX IF NOT EXISTS s_code ON sessions (code, at);
CREATE TABLE IF NOT EXISTS mistakes (id INTEGER PRIMARY KEY AUTOINCREMENT, code TEXT, sid TEXT, created INTEGER, scenario TEXT, said TEXT, better TEXT, hint_zh TEXT, meaning_zh TEXT, box INTEGER DEFAULT 0, due INTEGER, done INTEGER DEFAULT 0);
CREATE INDEX IF NOT EXISTS m_code ON mistakes (code, due);
CREATE TABLE IF NOT EXISTS settings (k TEXT PRIMARY KEY, v TEXT);
CREATE TABLE IF NOT EXISTS iv_jobs (id INTEGER PRIMARY KEY AUTOINCREMENT, code TEXT, at INTEGER, del INTEGER DEFAULT 0, data TEXT);
CREATE TABLE IF NOT EXISTS iv_runs (id INTEGER PRIMARY KEY AUTOINCREMENT, code TEXT, sc TEXT, round INTEGER, score INTEGER, at INTEGER, data TEXT);
