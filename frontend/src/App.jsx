import { useState, useRef, useEffect } from 'react';

const SUGGESTIONS = ['Black Hole', 'Nebula', 'Dark Matter', 'Neutron Star', 'Milky Way', 'Exoplanet'];

export default function App() {
  const [term, setTerm] = useState('');
  const [explanation, setExplanation] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState('');
  const inputRef = useRef(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  async function handleSearch(value) {
    const query = (value ?? term).trim();

    if (!query) {
      setError('Please type a space concept first.');
      return;
    }

    setLoading(true);
    setError('');
    setExplanation('');
    setSearched(query);

    try {
      const res = await fetch('/api/explain', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ term: query }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error ?? 'Something went wrong. Please try again.');
      } else {
        setExplanation(data.explanation);
      }
    } catch {
      setError('Could not reach the server. Make sure the backend is running.');
    } finally {
      setLoading(false);
    }
  }

  function handleKeyDown(e) {
    if (e.key === 'Enter') handleSearch();
  }

  function handleSuggestion(label) {
    setTerm(label);
    handleSearch(label);
  }

  return (
    <div className="app">
      <div className="stars" aria-hidden="true" />
      <div className="stars2" aria-hidden="true" />
      <div className="stars3" aria-hidden="true" />

      <main className="container">
        <header className="header">
          <div className="logo">✦</div>
          <h1 className="title">Space</h1>
          <p className="subtitle">Explore the universe, one concept at a time</p>
        </header>

        <div className="search-wrapper">
          <div className="search-box">
            <span className="search-icon">🔭</span>
            <input
              ref={inputRef}
              type="text"
              className="search-input"
              placeholder="Type a space concept…"
              value={term}
              onChange={(e) => setTerm(e.target.value)}
              onKeyDown={handleKeyDown}
              maxLength={200}
              aria-label="Space concept search"
            />
            <button
              className="search-btn"
              onClick={() => handleSearch()}
              disabled={loading}
              aria-label="Search"
            >
              {loading ? <span className="spinner" /> : 'Explore'}
            </button>
          </div>

          <div className="suggestions" role="list" aria-label="Suggested topics">
            {SUGGESTIONS.map((s) => (
              <button
                key={s}
                className="chip"
                onClick={() => handleSuggestion(s)}
                role="listitem"
                disabled={loading}
              >
                {s}
              </button>
            ))}
          </div>
        </div>

        {error && (
          <div className="card error-card" role="alert">
            <span className="card-icon">⚠️</span>
            <p>{error}</p>
          </div>
        )}

        {loading && (
          <div className="card loading-card" aria-live="polite">
            <div className="orbit" aria-hidden="true">
              <div className="planet" />
            </div>
            <p>Scanning the cosmos for <strong>"{searched}"</strong>…</p>
          </div>
        )}

        {!loading && explanation && (
          <div className="card result-card" aria-live="polite">
            <div className="result-header">
              <span className="result-icon">🌌</span>
              <h2 className="result-title">{searched}</h2>
            </div>
            <p className="result-text">{explanation}</p>
          </div>
        )}

        {!loading && !explanation && !error && (
          <div className="empty-state">
            <p>Type any space topic above and press <kbd>Enter</kbd> to begin your journey.</p>
          </div>
        )}
      </main>
    </div>
  );
}
