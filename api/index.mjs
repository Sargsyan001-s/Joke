import express from "express";
import cors from "cors";
import pool from "./src/utils/mysqlPool.mjs";

const app = express();
const PORT = 5000;
const OFFICIAL_JOKE_URL = "https://official-joke-api.appspot.com";
const GOOGLE_TRANSLATE_URL = "https://translate.googleapis.com/translate_a/single";
const CREATE_JOKES_TABLE_SQL = `CREATE TABLE IF NOT EXISTS jokes (
  id INT AUTO_INCREMENT PRIMARY KEY,
  type VARCHAR(100),
  setup TEXT,
  punchline TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
)`;

let jokesTableReady = false;

app.use(cors());
app.use(express.json());

app.get("/", (_, res) => {
  res.send("Hello from joke API");
});

app.get("/api/health", async (_, res) => {
  try {
    const [rows] = await pool.promise().query("SELECT 1 AS ok");
    res.json({ status: "ok", db: rows[0]?.ok === 1 });
  } catch {
    res.status(500).json({ status: "error", db: false });
  }
});

app.get("/api/joke", async (req, res) => {
  const category = req.query.category === "programming" ? "programming" : "any";
  const endpoint =
    category === "programming"
      ? `${OFFICIAL_JOKE_URL}/jokes/programming/random`
      : `${OFFICIAL_JOKE_URL}/random_joke`;

  try {
    const response = await fetch(endpoint);
    if (!response.ok) {
      throw new Error("Official Joke API is unavailable");
    }

    const payload = await response.json();
    const joke = Array.isArray(payload) ? payload[0] : payload;
    const [setupRu, punchlineRu] = await Promise.all([
      translateToRussian(joke.setup),
      translateToRussian(joke.punchline)
    ]);
    const type = joke.type ?? category;

    // Do not fail the user request if DB is temporarily unavailable.
    try {
      await ensureJokesTable();
      await pool
        .promise()
        .query("INSERT INTO jokes (type, setup, punchline) VALUES (?, ?, ?)", [
          type,
          setupRu,
          punchlineRu
        ]);
    } catch (dbError) {
      console.error("DB save skipped:", dbError.message);
    }

    res.json({
      type,
      setup: setupRu,
      punchline: punchlineRu
    });
  } catch {
    res.status(502).json({
      message: "Не удалось получить шутку из внешнего API"
    });
  }
});

app.get("/api/jokes", async (_, res) => {
  try {
    await ensureJokesTable();

    const [rows] = await pool
      .promise()
      .query("SELECT id, type, setup, punchline, created_at FROM jokes ORDER BY id DESC LIMIT 20");
    res.json(rows);
  } catch {
    res.status(500).json({ message: "Не удалось получить список шуток" });
  }
});

async function ensureJokesTable() {
  if (jokesTableReady) {
    return;
  }

  await pool.promise().query(CREATE_JOKES_TABLE_SQL);
  jokesTableReady = true;
}

async function translateToRussian(text) {
  if (!text) {
    return text;
  }

  const params = new URLSearchParams({
    client: "gtx",
    sl: "en",
    tl: "ru",
    dt: "t",
    q: text
  });

  try {
    const response = await fetch(`${GOOGLE_TRANSLATE_URL}?${params.toString()}`);
    if (!response.ok) {
      return text;
    }

    const translated = await response.json();
    const chunks = translated?.[0];
    if (!Array.isArray(chunks)) {
      return text;
    }

    return chunks
      .map((part) => (Array.isArray(part) ? part[0] : ""))
      .join("")
      .trim() || text;
  } catch {
    return text;
  }
}

app.listen(PORT, "0.0.0.0", () => {
  console.log(`API is running on http://0.0.0.0:${PORT}`);
});
