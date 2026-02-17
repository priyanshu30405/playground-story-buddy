import { useCallback, useEffect, useRef, useState } from 'react'
import './App.css'

type Role = 'assistant' | 'user'

interface ChatMessage {
  role: Role
  content: string
}

interface UiAction {
  type: 'changeBackgroundColor'
  color: string
}

declare global {
  interface Window {
    webkitSpeechRecognition?: any
    SpeechRecognition?: any
  }
}

const IMAGE_URL =
  '/playground.jpg'

function App() {
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [isConversationRunning, setIsConversationRunning] = useState(false)
  const [timeLeft, setTimeLeft] = useState(60)
  const [isListening, setIsListening] = useState(false)
  const [backgroundColor, setBackgroundColor] = useState<string>('#fef3c7')
  const [error, setError] = useState<string | null>(null)

  const recognitionRef = useRef<any | null>(null)
  const timerRef = useRef<number | null>(null)

  useEffect(() => {
    const SpeechRecognitionCtor =
      window.SpeechRecognition || window.webkitSpeechRecognition

    if (!SpeechRecognitionCtor) {
      setError(
        'Your browser does not support speech recognition. Please use Chrome for the full experience.'
      )
      return
    }

    const recognition = new SpeechRecognitionCtor()
    recognition.lang = 'en-US'
    recognition.interimResults = false
    recognition.maxAlternatives = 1
    recognitionRef.current = recognition
  }, [])

  useEffect(() => {
    if (!isConversationRunning) {
      if (timerRef.current) {
        window.clearInterval(timerRef.current)
      }
      setTimeLeft(60)
    }
  }, [isConversationRunning])

  const speak = useCallback(async (text: string) => {
    const synth = window.speechSynthesis
    if (!synth) return

    return new Promise<void>((resolve) => {
      const utterance = new SpeechSynthesisUtterance(text)
      utterance.onend = () => resolve()
      utterance.onerror = () => resolve()
      synth.speak(utterance)
    })
  }, [])

  const listenOnce = useCallback(async (): Promise<string | null> => {
    const recognition = recognitionRef.current
    if (!recognition) return null

    setIsListening(true)

    return new Promise((resolve) => {
      let resolved = false

      recognition.onresult = (event: any) => {
        if (resolved) return
        resolved = true
        const transcript = event.results[0][0].transcript
        setIsListening(false)
        recognition.stop()
        resolve(transcript)
      }

      recognition.onerror = () => {
        if (resolved) return
        resolved = true
        setIsListening(false)
        recognition.stop()
        resolve(null)
      }

      recognition.onend = () => {
        if (resolved) return
        resolved = true
        setIsListening(false)
        resolve(null)
      }

      recognition.start()
    })
  }, [])

  const applyUiAction = useCallback((action: UiAction | null) => {
    if (!action) return
    if (action.type === 'changeBackgroundColor') {
      setBackgroundColor(action.color)
    }
  }, [])

  const sendToBackend = useCallback(
    async (conversation: ChatMessage[]): Promise<{ text: string; uiAction: UiAction | null }> => {
      const response = await fetch('http://localhost:5174/api/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          messages: conversation,
        }),
      })

      if (!response.ok) {
        throw new Error('Failed to contact AI backend')
      }

      const data = await response.json()
      return {
        text: data.text as string,
        uiAction: (data.uiAction as UiAction) ?? null,
      }
    },
    []
  )

  const startConversation = useCallback(async () => {
    if (isConversationRunning) return
    setError(null)
    setMessages([])
    setIsConversationRunning(true)

    const startedAt = Date.now()
    setTimeLeft(60)

    timerRef.current = window.setInterval(() => {
      const secondsPassed = Math.floor((Date.now() - startedAt) / 1000)
      const remaining = Math.max(60 - secondsPassed, 0)
      setTimeLeft(remaining)
    }, 1000)

    try {
      let conversation: ChatMessage[] = []

      const intro = await sendToBackend(conversation)
      applyUiAction(intro.uiAction)
      conversation = [...conversation, { role: 'assistant', content: intro.text }]
      setMessages([...conversation])
      await speak(intro.text)

      while (Date.now() - startedAt < 60_000) {
        const userSpeech = await listenOnce()
        if (!userSpeech) {
          break
        }

        conversation = [...conversation, { role: 'user', content: userSpeech }]
        setMessages([...conversation])

        const aiTurn = await sendToBackend(conversation)
        applyUiAction(aiTurn.uiAction)
        conversation = [...conversation, { role: 'assistant', content: aiTurn.text }]
        setMessages([...conversation])
        await speak(aiTurn.text)
      }

      await speak('It was fun talking with you. Bye for now!')
    } catch (e: any) {
      console.error(e)
      setError('Something went wrong while talking to the AI.')
    } finally {
      setIsConversationRunning(false)
      setIsListening(false)
      if (timerRef.current) {
        window.clearInterval(timerRef.current)
        timerRef.current = null
      }
      setTimeLeft(0)
    }
  }, [applyUiAction, isConversationRunning, listenOnce, sendToBackend, speak])

  return (
    <div className="app-root" style={{ background: backgroundColor }}>
      <div className="app-shell">
        <header className="app-header">
          <div>
            <h1>Playground Story Buddy</h1>
            <p className="subtitle">A 1‑minute friendly AI chat about the picture</p>
          </div>
          <div className="status-area">
            <div className="timer-pill">
              <span className="timer-label">Time left</span>
              <span className="timer-value">{timeLeft}s</span>
            </div>
            <button
              className="primary-button"
              disabled={isConversationRunning}
              onClick={startConversation}
            >
              {isConversationRunning ? 'Talking…' : 'Start 1‑minute chat'}
            </button>
          </div>
        </header>

        <main className="content">
          <section className="image-panel">
            <div className="image-frame">
              <img src={IMAGE_URL} alt="Colorful playground with children playing" />
            </div>
            <p className="image-caption">
              Look at this playground! When you click start, your AI friend will talk with you about
              this picture.
            </p>
            <div className="mic-status">
              <div className={`mic-indicator ${isListening ? 'listening' : ''}`} />
              <span>{isListening ? 'Listening to you…' : 'Waiting to listen'}</span>
            </div>
          </section>

          <section className="chat-panel">
            <div className="chat-log">
              {messages.length === 0 && (
                <div className="chat-placeholder">
                  Press <strong>Start 1‑minute chat</strong> and speak when you see “Listening…”.
                </div>
              )}
              {messages.map((msg, index) => (
                <div
                  key={index}
                  className={`chat-bubble ${msg.role === 'assistant' ? 'assistant' : 'user'}`}
                >
                  <span className="role-label">
                    {msg.role === 'assistant' ? 'Buddy' : 'You'}
                  </span>
                  <p>{msg.content}</p>
                </div>
              ))}
            </div>

            {error && <div className="error-banner">{error}</div>}

            <div className="hint-text">
              Tip: For the best experience, use Chrome with your microphone enabled and speak in
              short sentences.
            </div>
          </section>
        </main>
      </div>
    </div>
  )
}

export default App
