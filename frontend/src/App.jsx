import { useState, useRef, useEffect, useCallback } from 'react';

const SUGGESTIONS = ['Black Hole', 'Nebula', 'Dark Matter', 'Neutron Star', 'Milky Way', 'Exoplanet'];
const OPTION_LABELS = ['A', 'B', 'C', 'D'];

/* ─── Ambient Music Hook ────────────────────────────────────────────────────── */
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

    const layers = [
      { freq: 55,  type: 'sine',     gain: 0.6,  lfoRate: 0.05, lfoDepth: 2   },
      { freq: 110, type: 'sine',     gain: 0.35, lfoRate: 0.07, lfoDepth: 3   },
      { freq: 220, type: 'triangle', gain: 0.2,  lfoRate: 0.11, lfoDepth: 5   },
      { freq: 330, type: 'sine',     gain: 0.1,  lfoRate: 0.03, lfoDepth: 1.5 },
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

/* ─── App ────────────────────────────────────────────────────────────────────── */
export default function App() {
  // Explore mode
  const [term, setTerm] = useState('');
  const [explanation, setExplanation] = useState('');
  const [exploreError, setExploreError] = useState('');
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState('');
  const inputRef = useRef(null);

  // Quiz mode
  const [mode, setMode] = useState('explore'); // 'explore' | 'quiz'
  const [totalScore, setTotalScore] = useState(() => {
    const saved = localStorage.getItem('space-total-score');
    return saved ? parseInt(saved, 10) : 0;
  });
  const [sessionScore, setSessionScore] = useState(0);
  const [quizQuestion, setQuizQuestion] = useState(null);
  const [quizLoading, setQuizLoading] = useState(false);
  const [quizError, setQuizError] = useState('');
  const [selectedOption, setSelectedOption] = useState(null);
  const [answered, setAnswered] = useState(false);
  const [questionCount, setQuestionCount] = useState(0);
  const [scoreFlash, setScoreFlash] = useState(false);

  const { playing, toggle: toggleMusic } = useSpaceAmbient();

  useEffect(() => {
    localStorage.setItem('space-total-score', totalScore);
  }, [totalScore]);

  useEffect(() => {
    if (mode === 'explore') inputRef.current?.focus();
  }, [mode]);

  /* ── Explore handlers ── */
  async function handleSearch(value) {
    const query = (value ?? term).trim();
    if (!query) { setExploreError('Please type a space concept first.'); return; }
    setLoading(true);
    setExploreError('');
    setExplanation('');
    setSearched(query);
    try {
      const res = await fetch('/api/explain', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ term: query }),
      });
      const data = await res.json();
      if (!res.ok) setExploreError(data.error ?? 'Something went wrong. Please try again.');
      else setExplanation(data.explanation);
    } catch {
      setExploreError('Could not reach the server. Make sure the backend is running.');
    } finally {
      setLoading(false);
    }
  }

  function handleKeyDown(e) { if (e.key === 'Enter') handleSearch(); }
  function handleSuggestion(label) { setTerm(label); handleSearch(label); }

  /* ── Quiz handlers ── */
  async function fetchQuestion() {
    setQuizLoading(true);
    setQuizError('');
    setQuizQuestion(null);
    setSelectedOption(null);
    setAnswered(false);
    try {
      const res = await fetch('/api/quiz', { method: 'POST' });
      const data = await res.json();
      if (!res.ok) setQuizError(data.error ?? 'Could not load question.');
      else { setQuizQuestion(data); setQuestionCount(c => c + 1); }
    } catch {
      setQuizError('Could not reach the server. Make sure the backend is running.');
    } finally {
      setQuizLoading(false);
    }
  }

  function enterQuiz() {
    setMode('quiz');
    setSessionScore(0);
    setQuestionCount(0);
    fetchQuestion();
  }

  function exitQuiz() {
    setMode('explore');
    setQuizQuestion(null);
    setSelectedOption(null);
    setAnswered(false);
    setQuizError('');
  }

  function handleOptionClick(idx) {
    if (answered) return;
    setSelectedOption(idx);
    setAnswered(true);
    if (idx === quizQuestion.correctIndex) {
      setSessionScore(s => s + 1);
      setTotalScore(s => s + 1);
      setScoreFlash(true);
      setTimeout(() => setScoreFlash(false), 700);
    }
  }

  function optionClass(idx) {
    if (!answered) return 'quiz-option';
    if (idx === quizQuestion.correctIndex) return 'quiz-option quiz-option--correct';
    if (idx === selectedOption) return 'quiz-option quiz-option--wrong';
    return 'quiz-option quiz-option--dim';
  }

  /* ── Render ── */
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
        {/* ── Header ── */}
        <header className="header">
          <div className="logo">✦</div>
          <h1 className="title">Space</h1>
          <p className="subtitle">Explore the universe, one concept at a time</p>

          <div className={`total-score-badge ${scoreFlash ? 'quiz-score-badge--flash' : ''}`}>
            ✦ {totalScore} {totalScore === 1 ? 'point' : 'points'}
          </div>

          <div className="mode-tabs">
            <button
              className={`mode-tab ${mode === 'explore' ? 'mode-tab--active' : ''}`}
              onClick={exitQuiz}
            >
              🔭 Explore
            </button>
            <button
              className={`mode-tab ${mode === 'quiz' ? 'mode-tab--active' : ''}`}
              onClick={() => mode !== 'quiz' && enterQuiz()}
            >
              🧠 Test
            </button>
          </div>
        </header>

        {/* ══════════════ EXPLORE MODE ══════════════ */}
        {mode === 'explore' && (
          <>
            <div className="search-wrapper">
              <div className="search-box">
                <span className="search-icon">🔭</span>
                <input
                  ref={inputRef}
                  type="text"
                  className="search-input"
                  placeholder="Type a space concept…"
                  value={term}
                  onChange={e => setTerm(e.target.value)}
                  onKeyDown={handleKeyDown}
                  maxLength={200}
                  aria-label="Space concept search"
                />
                <button className="search-btn" onClick={() => handleSearch()} disabled={loading} aria-label="Search">
                  {loading ? <span className="spinner" /> : 'Explore'}
                </button>
              </div>
              <div className="suggestions" role="list" aria-label="Suggested topics">
                {SUGGESTIONS.map(s => (
                  <button key={s} className="chip" onClick={() => handleSuggestion(s)} role="listitem" disabled={loading}>
                    {s}
                  </button>
                ))}
              </div>
            </div>

            {exploreError && (
              <div className="card error-card" role="alert">
                <span className="card-icon">⚠️</span>
                <p>{exploreError}</p>
              </div>
            )}

            {loading && (
              <div className="card loading-card" aria-live="polite">
                <div className="orbit" aria-hidden="true"><div className="planet" /></div>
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

            {!loading && !explanation && !exploreError && (
              <div className="empty-state">
                <p>Type any space topic above and press <kbd>Enter</kbd> to begin your journey.</p>
              </div>
            )}
          </>
        )}

        {/* ══════════════ QUIZ MODE ══════════════ */}
        {mode === 'quiz' && (
          <div className="quiz-wrapper">
            {/* Score bar */}
            <div className="quiz-score-bar">
              <span className="quiz-score-label">Question {questionCount}</span>
              <span className={`quiz-score-badge ${scoreFlash ? 'quiz-score-badge--flash' : ''}`}>
                +{sessionScore} this session
              </span>
            </div>

            {quizLoading && (
              <div className="card loading-card">
                <div className="orbit" aria-hidden="true"><div className="planet" /></div>
                <p>Loading next question…</p>
              </div>
            )}

            {quizError && !quizLoading && (
              <div className="card error-card" role="alert">
                <span className="card-icon">⚠️</span>
                <p>{quizError}</p>
                <button className="quiz-retry-btn" onClick={fetchQuestion}>Try again</button>
              </div>
            )}

            {!quizLoading && quizQuestion && (
              <div className="card quiz-card" aria-live="polite">
                <p className="quiz-question">{quizQuestion.question}</p>

                <div className="quiz-options">
                  {quizQuestion.options.map((opt, idx) => (
                    <button
                      key={idx}
                      className={optionClass(idx)}
                      onClick={() => handleOptionClick(idx)}
                      disabled={answered}
                    >
                      <span className="quiz-option-label">{OPTION_LABELS[idx]}</span>
                      <span className="quiz-option-text">{opt}</span>
                    </button>
                  ))}
                </div>

                {answered && (
                  <div className={`quiz-feedback ${selectedOption === quizQuestion.correctIndex ? 'quiz-feedback--correct' : 'quiz-feedback--wrong'}`}>
                    <span className="quiz-feedback-icon">
                      {selectedOption === quizQuestion.correctIndex ? '🎉' : '💫'}
                    </span>
                    <div>
                      <p className="quiz-feedback-title">
                        {selectedOption === quizQuestion.correctIndex ? 'Correct! +1 point' : `The answer was: ${quizQuestion.options[quizQuestion.correctIndex]}`}
                      </p>
                      {quizQuestion.explanation && (
                        <p className="quiz-feedback-explanation">{quizQuestion.explanation}</p>
                      )}
                    </div>
                  </div>
                )}

                {answered && (
                  <div className="quiz-actions">
                    <button className="search-btn" onClick={fetchQuestion}>Next Question →</button>
                    <button className="quiz-exit-btn" onClick={exitQuiz}>Exit Quiz</button>
                  </div>
                )}
              </div>
            )}

            {!quizLoading && !quizQuestion && !quizError && (
              <div className="empty-state">
                <p>Get ready for your space quiz!</p>
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
