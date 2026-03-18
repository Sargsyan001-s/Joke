import { useEffect, useState } from "react";

const ENDPOINTS = {
  any: "https://official-joke-api.appspot.com/random_joke",
  programming: "https://official-joke-api.appspot.com/jokes/programming/random"
};

function normalizeJoke(payload) {
  if (Array.isArray(payload) && payload.length > 0) {
    return payload[0];
  }
  return payload;
}

export default function App() {
  const [joke, setJoke] = useState(null);
  const [mode, setMode] = useState("any");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const loadJoke = async (selectedMode = mode) => {
    setLoading(true);
    setError("");

    try {
      const response = await fetch(ENDPOINTS[selectedMode]);
      if (!response.ok) {
        throw new Error("API temporarily unavailable");
      }

      const data = await response.json();
      setJoke(normalizeJoke(data));
      setMode(selectedMode);
    } catch (err) {
      setError("Не удалось загрузить шутку. Попробуй еще раз.");
      setJoke(null);
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadJoke("any");
  }, []);

  return (
    <main className="page">
      <section className="card">
        <p className="badge">
          {mode === "programming" ? "Шутка для программиста" : "Случайная шутка"}
        </p>
        <h1>Joke API Demo</h1>
        <p className="subtitle">
          Маленькое React-приложение на Vite с красивым интерфейсом и живыми шутками.
        </p>

        <div className="controls">
          <button
            type="button"
            className="button primary"
            onClick={() => loadJoke("any")}
            disabled={loading}
          >
            Любая шутка
          </button>
          <button
            type="button"
            className="button ghost"
            onClick={() => loadJoke("programming")}
            disabled={loading}
          >
            Для программистов
          </button>
        </div>

        <article className="joke-box" aria-live="polite">
          {loading && <p className="state">Загружаем шутку...</p>}
          {!loading && error && <p className="state error">{error}</p>}
          {!loading && !error && joke && (
            <>
              <p className="setup">{joke.setup}</p>
              <p className="punchline">{joke.punchline}</p>
            </>
          )}
        </article>
      </section>
    </main>
  );
}
