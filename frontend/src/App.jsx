import { useState, useRef, useEffect, useCallback } from 'react';

const SUGGESTIONS = ['Black Hole', 'Nebula', 'Dark Matter', 'Neutron Star', 'Milky Way', 'Exoplanet'];

function useSpaceAmbient() {
  const ctxRef = useRef(null);
  const nodesRef = useRef([]);
  const [playing, setPlaying] = useState(false);

  const stop = useCallback(() => {
    nodesRef.current.forEach(n => { try { n.stop(); } catch {} });
    nodesRef.current = [];
    if (ctxRef.current) { ctxRef.current.close(); ctxRef.current = null; }
    setPlaying(false);
  }, []);

  const start = useCallback(() => {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    ctxRef.current = ctx;

    const master = ctx.createGain();
    master.gain.setValueAtTime(0, ctx.currentTime);
    master.gain.linearRampToValueAtTime(0.18, ctx.currentTime + 3);
    master.connect(ctx.destination);

    // Layers: deep drone, mid pad, high shimmer
    const layers = [
      { freq: 55,  type: 'sine',     gain: 0.6, lfoRate: 0.05, lfoDepth: 2  },
      { freq: 110, type: 'sine',     gain: 0.35, lfoRate: 0.07, lfoDepth: 3  },
      { freq: 220, type: 'triangle', gain: 0.2, lfoRate: 0.11, lfoDepth: 5  },
      { freq: 330, type: 'sine',     gain: 0.1, lfoRate: 0.03, lfoDepth: 1.5 },
    ];

    layers.forEach(({ freq, type, gain, lfoRate, lfoDepth }) => {
      const osc = ctx.createOscillator();
      const gainNode = ctx.createGain();
      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();

      osc.type = type;
      osc.frequency.value = freq;
      gainNode.gain.value = gain;
      lfo.frequency.value = lfoRate;
      lfoGain.gain.value = lfoDepth;

      lfo.connect(lfoGain);
      lfoGain.connect(osc.frequency);
      osc.connect(gainNode);
      gainNode.connect(master);

      lfo.start();
      osc.start();
      nodesRef.current.push(osc, lfo);
    });

    setPlaying(true);
  }, []);

  const toggle = useCallback(() => {
    if (playing) stop(); else start();
  }, [playing, start, stop]);

  useEffect(() => () => stop(), [stop]);

  return { playing, toggle };
}

export default function App() {
  const [term, setTerm] = useState('');
  const [explanation, setExplanation] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState('');
  const inputRef = useRef(null);
  const { playing, toggle: toggleMusic } = useSpaceAmbient();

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

      <button
        className={`music-btn ${playing ? 'music-btn--on' : ''}`}
        onClick={toggleMusic}
        aria-label={playing ? 'Stop ambient music' : 'Play ambient music'}
        title={playing ? 'Stop ambient music' : 'Play ambient music'}
      >
        {playing ? '🔊' : '🔇'}
      </button>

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
