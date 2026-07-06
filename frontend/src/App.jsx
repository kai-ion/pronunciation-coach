import React, { useState } from 'react'
import Recorder from './components/Recorder'
import Feedback from './components/Feedback'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000'

const SENTENCES = [
  "The weather is beautiful today.",
  "She asked him to help with the project.",
  "I would have worked harder if I had known.",
  "The restaurant's atmosphere was particularly inviting.",
  "He thoroughly enjoyed the theatrical performance.",
  "Statistics show a significant increase in productivity.",
  "The pharmaceutical company announced breakthrough results.",
  "Despite the circumstances, they persevered admirably.",
]

function App() {
  const [currentSentence, setCurrentSentence] = useState(SENTENCES[0])
  const [result, setResult] = useState(null)
  const [feedback, setFeedback] = useState('')
  const [loading, setLoading] = useState(false)
  const [sentenceIndex, setSentenceIndex] = useState(0)

  const handleTranscript = async (transcript, wordConfidences, durationSeconds) => {
    setLoading(true)

    // Step 1: Score the pronunciation
    const scoreRes = await fetch(`${API_URL}/score`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        expected: currentSentence,
        transcript,
        wordConfidences,
        durationSeconds,
        userId: 'user-1',
      }),
    })
    const scoreData = await scoreRes.json()
    setResult(scoreData)

    // Step 2: Get AI feedback
    const feedbackRes = await fetch(`${API_URL}/feedback`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        expected: currentSentence,
        transcript,
        score: scoreData.score,
        mistakes: scoreData.mistakes,
        userId: 'user-1',
      }),
    })
    const feedbackData = await feedbackRes.json()
    setFeedback(feedbackData.feedback)
    setLoading(false)
  }

  const nextSentence = () => {
    const next = (sentenceIndex + 1) % SENTENCES.length
    setSentenceIndex(next)
    setCurrentSentence(SENTENCES[next])
    setResult(null)
    setFeedback('')
  }

  return (
    <div style={{ maxWidth: 700, margin: '0 auto', padding: 20, fontFamily: 'system-ui' }}>
      <h1>Pronunciation Coach</h1>
      <p style={{ color: '#666' }}>Read the sentence below aloud. Get instant feedback on your pronunciation.</p>

      <div style={{
        background: '#f0f7ff',
        border: '2px solid #3b82f6',
        borderRadius: 12,
        padding: 24,
        marginBottom: 24,
        fontSize: 22,
        textAlign: 'center',
        lineHeight: 1.6,
      }}>
        {currentSentence}
      </div>

      <Recorder onTranscript={handleTranscript} />

      {loading && <p style={{ textAlign: 'center', color: '#666' }}>Analyzing your pronunciation...</p>}

      {result && <Feedback result={result} feedback={feedback} />}

      <div style={{ textAlign: 'center', marginTop: 20 }}>
        <button
          onClick={nextSentence}
          style={{
            padding: '10px 24px',
            fontSize: 16,
            borderRadius: 8,
            border: 'none',
            background: '#10b981',
            color: 'white',
            cursor: 'pointer',
          }}
        >
          Next Sentence →
        </button>
      </div>
    </div>
  )
}

export default App
