import React, { useMemo, useState } from 'react'
import AppLayout from '@/components/layout/AppLayout'

type TabKey = 'home' | 'statistics' | 'settings' | 'workout' | 'nutrition'

interface ChatEntry {
  id: string
  role: 'assistant' | 'user'
  content: string
}

const navItems: Array<{ key: TabKey; label: string }> = [
  { key: 'home', label: 'Home' },
  { key: 'statistics', label: 'Statistics' },
  { key: 'settings', label: 'Settings' },
  { key: 'workout', label: 'Workout' },
  { key: 'nutrition', label: 'Nutrition' },
]

const assistantReplies = [
  'Great session potential today. Start with a 6-minute mobility warm-up, then move into strength blocks.',
  'Your activity is strong. A 20-minute zone-2 walk this evening will improve recovery and consistency.',
  'For nutrition, prioritize protein in your next meal and hydrate with at least 500 ml of water.',
  'Your weekly trend suggests you perform best with shorter, focused workouts between 25 and 40 minutes.',
]

const workoutPlan = [
  { name: 'Goblet Squat', duration: '4 sets x 10 reps', focus: 'Lower body strength' },
  { name: 'Romanian Deadlift', duration: '3 sets x 12 reps', focus: 'Posterior chain' },
  { name: 'Push-ups', duration: '4 sets x 12 reps', focus: 'Upper body endurance' },
  { name: 'Plank Hold', duration: '3 rounds x 45 sec', focus: 'Core stability' },
  { name: 'Assault Bike Intervals', duration: '10 min', focus: 'Conditioning finisher' },
]

const nutritionPlan = [
  { meal: 'Breakfast', title: 'Greek Yogurt Power Bowl', details: 'Berries, oats, chia, and almonds. 38g protein.' },
  { meal: 'Lunch', title: 'Chicken Quinoa Plate', details: 'Grilled chicken, quinoa, spinach, olive oil. 52g protein.' },
  { meal: 'Dinner', title: 'Salmon Recovery Dish', details: 'Salmon, sweet potato, mixed greens. Omega-3 and micronutrients.' },
]

const suggestions = [
  'Design a 30-minute workout for today',
  'How can I improve recovery this week?',
  'Give me a high-protein dinner idea',
]

const App: React.FC = () => {
  const [isAuthenticated, setIsAuthenticated] = useState(false)
  const [activeTab, setActiveTab] = useState<TabKey>('home')
  const [isChatOpen, setIsChatOpen] = useState(false)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')

  const [messages, setMessages] = useState<ChatEntry[]>([
    {
      id: 'welcome',
      role: 'assistant',
      content: 'Welcome to KINEVO AI. I can help with workouts, progress, recovery, and nutrition planning.',
    },
  ])
  const [chatInput, setChatInput] = useState('')

  const loginEnabled = email.trim().length > 0 && password.trim().length > 0

  const dailySummary = useMemo(() => {
    return {
      activity: 70,
      calories: 1860,
      steps: 9340,
      activeMinutes: 54,
    }
  }, [])

  const openHomeFromSocial = () => {
    setIsAuthenticated(true)
    setActiveTab('home')
    setIsChatOpen(false)
  }

  const handleEmailLogin = (event: React.FormEvent) => {
    event.preventDefault()
    if (!loginEnabled) {
      return
    }
    setIsAuthenticated(true)
    setActiveTab('home')
    setIsChatOpen(false)
  }

  const handleSend = () => {
    const normalized = chatInput.trim()
    if (!normalized) {
      return
    }

    const userMessage: ChatEntry = {
      id: crypto.randomUUID(),
      role: 'user',
      content: normalized,
    }

    const assistantMessage: ChatEntry = {
      id: crypto.randomUUID(),
      role: 'assistant',
      content: assistantReplies[Math.floor(Math.random() * assistantReplies.length)],
    }

    setMessages((prev) => [...prev, userMessage, assistantMessage])
    setChatInput('')
  }

  const handleSuggestion = (text: string) => {
    setChatInput(text)
  }

  if (!isAuthenticated) {
    return (
      <AppLayout>
        <main className="auth-shell" role="main" aria-label="Login screen">
          <section className="auth-card">
            <p className="brand">KINEVO</p>
            <h1 className="auth-title">Welcome back</h1>
            <p className="auth-subtitle">Train better. Recover smarter. Stay consistent.</p>

            <form className="auth-form" onSubmit={handleEmailLogin}>
              <label className="field-label" htmlFor="login-email">Email</label>
              <input
                id="login-email"
                type="email"
                placeholder="you@example.com"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                autoComplete="email"
              />

              <label className="field-label" htmlFor="login-password">Password</label>
              <input
                id="login-password"
                type="password"
                placeholder="Enter your password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                autoComplete="current-password"
              />

              <button className="btn btn-primary" type="submit" disabled={!loginEnabled}>
                Log in
              </button>
            </form>

            <div className="social-actions">
              <button className="btn btn-social" type="button" onClick={openHomeFromSocial}>
                Continue with Google
              </button>
              <button className="btn btn-social" type="button" onClick={openHomeFromSocial}>
                Continue with Apple
              </button>
            </div>

            <p className="sign-up-copy">Don't have an account, <button type="button">Sign up</button></p>
          </section>
        </main>
      </AppLayout>
    )
  }

  return (
    <AppLayout>
      <main className="app-shell" role="main">
        <section className="screen-content" aria-live="polite">
          {!isChatOpen && activeTab === 'home' && (
            <>
              <section className="panel hero-panel">
                <p className="panel-kicker">Daily activity: 70%</p>
                <h2>Home</h2>
                <p>
                  You are in a strong rhythm. Keep your intensity moderate and finish with a recovery block.
                </p>
                <div className="stat-grid">
                  <article>
                    <span>Calories</span>
                    <strong>{dailySummary.calories}</strong>
                  </article>
                  <article>
                    <span>Steps</span>
                    <strong>{dailySummary.steps}</strong>
                  </article>
                  <article>
                    <span>Active min</span>
                    <strong>{dailySummary.activeMinutes}</strong>
                  </article>
                </div>
                <button className="btn btn-primary" type="button">start workout</button>
              </section>

              <section className="panel">
                <div className="panel-head">
                  <h3>Performance highlights</h3>
                  <span>Weekly trend</span>
                </div>
                <ul className="clean-list">
                  <li>Strength output is up 9% compared with last week.</li>
                  <li>Recovery quality improves when hydration exceeds 2.2L/day.</li>
                  <li>Morning training blocks show better adherence.</li>
                </ul>
              </section>
            </>
          )}

          {!isChatOpen && activeTab === 'statistics' && (
            <section className="panel">
              <h2>Statistics</h2>
              <div className="metric-stack">
                <article className="metric-card">
                  <span>Calorias quemadas</span>
                  <strong>12,480 kcal</strong>
                </article>
                <article className="metric-card">
                  <span>Numero de pasos</span>
                  <strong>61,320</strong>
                </article>
                <article className="metric-card">
                  <span>Tiempo de actividad</span>
                  <strong>327 min</strong>
                </article>
              </div>
              <h3>Consejos</h3>
              <ul className="clean-list">
                <li>Prioriza 7-8 horas de sueno para consolidar el progreso.</li>
                <li>Incluye un dia de descarga cada 7-10 dias.</li>
                <li>Usa sesiones cortas de movilidad para reducir fatiga acumulada.</li>
              </ul>
            </section>
          )}

          {!isChatOpen && activeTab === 'settings' && (
            <section className="panel">
              <h2>Settings</h2>
              <div className="settings-form">
                <label className="field-label" htmlFor="settings-name">Name</label>
                <input id="settings-name" type="text" defaultValue="Alex Carter" />

                <label className="field-label" htmlFor="settings-plan">Plan</label>
                <select id="settings-plan" defaultValue="pro">
                  <option value="starter">Starter</option>
                  <option value="pro">Pro</option>
                  <option value="elite">Elite</option>
                </select>

                <label className="field-label" htmlFor="settings-password">Password</label>
                <input id="settings-password" type="password" defaultValue="StrongPassword123" />

                <label className="field-label" htmlFor="settings-notes">Preferences</label>
                <textarea
                  id="settings-notes"
                  rows={4}
                  defaultValue="Morning sessions, strength focus, moderate cardio."
                />

                <button className="btn btn-primary" type="button">Save changes</button>
              </div>
            </section>
          )}

          {!isChatOpen && activeTab === 'workout' && (
            <section className="panel">
              <h2>Workout</h2>
              <p className="muted-copy">Recommended exercises from KINEVO today</p>
              <div className="workout-list">
                {workoutPlan.map((exercise) => (
                  <article key={exercise.name} className="workout-item">
                    <div>
                      <h3>{exercise.name}</h3>
                      <p>{exercise.focus}</p>
                    </div>
                    <span>{exercise.duration}</span>
                  </article>
                ))}
              </div>
            </section>
          )}

          {!isChatOpen && activeTab === 'nutrition' && (
            <section className="panel">
              <h2>Nutrition</h2>
              <p className="muted-copy">Plan nutricional recomendado para desayuno, almuerzo y cena</p>
              <div className="meal-stack">
                {nutritionPlan.map((meal) => (
                  <article key={meal.meal} className="meal-card">
                    <span>{meal.meal}</span>
                    <h3>{meal.title}</h3>
                    <p>{meal.details}</p>
                  </article>
                ))}
              </div>
            </section>
          )}

          {isChatOpen && (
            <section className="chat-panel" aria-label="AI chat">
              <div className="chat-head">
                <div>
                  <p>KINEVO AI</p>
                  <h2>Performance Assistant</h2>
                </div>
                <button type="button" className="chat-close" onClick={() => setIsChatOpen(false)}>
                  Back
                </button>
              </div>

              <div className="chat-feed">
                {messages.map((entry) => (
                  <article key={entry.id} className={`chat-bubble ${entry.role === 'assistant' ? 'assistant' : 'user'}`}>
                    {entry.content}
                  </article>
                ))}
              </div>

              <div className="quick-prompts">
                {suggestions.map((suggestion) => (
                  <button key={suggestion} type="button" onClick={() => handleSuggestion(suggestion)}>
                    {suggestion}
                  </button>
                ))}
              </div>

              <div className="chat-input-row">
                <input
                  type="text"
                  value={chatInput}
                  onChange={(event) => setChatInput(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter') {
                      event.preventDefault()
                      handleSend()
                    }
                  }}
                  placeholder="Ask about workouts, recovery, nutrition..."
                />
                <button type="button" onClick={handleSend}>Send</button>
              </div>
            </section>
          )}
        </section>

        <button
          type="button"
          className={`ai-fab ${isChatOpen ? 'active' : ''}`}
          aria-label="Open AI assistant"
          onClick={() => setIsChatOpen(true)}
        >
          AI
        </button>

        <nav className="bottom-nav" aria-label="Primary tabs">
          {navItems.map((item) => (
            <button
              key={item.key}
              type="button"
              className={activeTab === item.key && !isChatOpen ? 'is-active' : ''}
              onClick={() => {
                setActiveTab(item.key)
                setIsChatOpen(false)
              }}
            >
              <span>{item.label}</span>
            </button>
          ))}
        </nav>
      </main>
    </AppLayout>
  )
}

export default App

