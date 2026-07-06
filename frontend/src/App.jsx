import React, { useState } from 'react'
import Recorder from './components/Recorder'
import Feedback from './components/Feedback'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000'

const LANGUAGES = [
  { code: 'en-US', label: 'English (US)', flag: '🇺🇸' },
  { code: 'en-GB', label: 'English (UK)', flag: '🇬🇧' },
  { code: 'es-US', label: 'Spanish (US)', flag: '🇲🇽' },
  { code: 'es-ES', label: 'Spanish (Spain)', flag: '🇪🇸' },
  { code: 'fr-FR', label: 'French', flag: '🇫🇷' },
  { code: 'fr-CA', label: 'French (Canadian)', flag: '🇨🇦' },
  { code: 'de-DE', label: 'German', flag: '🇩🇪' },
  { code: 'it-IT', label: 'Italian', flag: '🇮🇹' },
  { code: 'pt-BR', label: 'Portuguese (Brazil)', flag: '🇧🇷' },
  { code: 'ja-JP', label: 'Japanese', flag: '🇯🇵' },
  { code: 'ko-KR', label: 'Korean', flag: '🇰🇷' },
  { code: 'zh-CN', label: 'Chinese (Mandarin)', flag: '🇨🇳' },
  { code: 'zh-HK', label: 'Chinese (Cantonese)', flag: '🇭🇰' },
  { code: 'hi-IN', label: 'Hindi', flag: '🇮🇳' },
  { code: 'ar-AE', label: 'Arabic (Gulf)', flag: '🇦🇪' },
  { code: 'ru-RU', label: 'Russian', flag: '🇷🇺' },
  { code: 'nl-NL', label: 'Dutch', flag: '🇳🇱' },
  { code: 'vi-VN', label: 'Vietnamese', flag: '🇻🇳' },
  { code: 'th-TH', label: 'Thai', flag: '🇹🇭' },
  { code: 'id-ID', label: 'Indonesian', flag: '🇮🇩' },
  { code: 'tl-PH', label: 'Tagalog/Filipino', flag: '🇵🇭' },
  { code: 'tr-TR', label: 'Turkish', flag: '🇹🇷' },
  { code: 'pl-PL', label: 'Polish', flag: '🇵🇱' },
  { code: 'sv-SE', label: 'Swedish', flag: '🇸🇪' },
]

const SENTENCES_BY_LANGUAGE = {
  'en-US': [
    "The weather is beautiful today.",
    "She asked him to help with the project.",
    "I would have worked harder if I had known.",
    "The restaurant's atmosphere was particularly inviting.",
    "He thoroughly enjoyed the theatrical performance.",
    "Statistics show a significant increase in productivity.",
    "The pharmaceutical company announced breakthrough results.",
    "Despite the circumstances, they persevered admirably.",
  ],
  'en-GB': [
    "The weather is rather lovely this afternoon.",
    "Could you pass me the aluminium foil, please?",
    "The neighbourhood has changed quite considerably.",
    "She scheduled a meeting for next Wednesday.",
    "The organisation announced their quarterly results.",
  ],
  'es-US': [
    "El clima está muy bonito hoy.",
    "Ella le pidió ayuda con el proyecto.",
    "Me gustaría haber trabajado más duro.",
    "El restaurante tenía un ambiente muy agradable.",
    "A pesar de las circunstancias, perseveraron.",
  ],
  'es-ES': [
    "El tiempo es precioso hoy.",
    "Le pidió que le ayudara con el proyecto.",
    "Habría trabajado más si lo hubiera sabido.",
    "El ambiente del restaurante era particularmente acogedor.",
    "Las estadísticas muestran un aumento significativo.",
  ],
  'fr-FR': [
    "Le temps est magnifique aujourd'hui.",
    "Elle lui a demandé de l'aider avec le projet.",
    "J'aurais travaillé plus dur si j'avais su.",
    "L'atmosphère du restaurant était particulièrement accueillante.",
    "Malgré les circonstances, ils ont persévéré admirablement.",
  ],
  'fr-CA': [
    "Il fait vraiment beau aujourd'hui.",
    "Elle lui a demandé de l'aider avec le projet.",
    "J'aurais travaillé plus fort si j'avais su.",
    "L'ambiance du restaurant était vraiment invitante.",
    "Les statistiques montrent une augmentation significative.",
  ],
  'de-DE': [
    "Das Wetter ist heute wunderschön.",
    "Sie bat ihn, ihr beim Projekt zu helfen.",
    "Ich hätte härter gearbeitet, wenn ich es gewusst hätte.",
    "Die Atmosphäre des Restaurants war besonders einladend.",
    "Trotz der Umstände haben sie bewundernswert durchgehalten.",
  ],
  'it-IT': [
    "Il tempo è bellissimo oggi.",
    "Gli ha chiesto di aiutarla con il progetto.",
    "Avrei lavorato di più se lo avessi saputo.",
    "L'atmosfera del ristorante era particolarmente invitante.",
    "Nonostante le circostanze, hanno perseverato ammirevolmente.",
  ],
  'pt-BR': [
    "O tempo está lindo hoje.",
    "Ela pediu a ele para ajudar com o projeto.",
    "Eu teria trabalhado mais se tivesse sabido.",
    "A atmosfera do restaurante era particularmente convidativa.",
    "Apesar das circunstâncias, eles perseveraram admiravelmente.",
  ],
  'ja-JP': [
    "今日はとても良い天気です。",
    "彼女は彼にプロジェクトを手伝うように頼みました。",
    "知っていたら、もっと頑張っていたでしょう。",
    "レストランの雰囲気は特に魅力的でした。",
    "困難な状況にもかかわらず、彼らは立派にやり遂げました。",
  ],
  'ko-KR': [
    "오늘 날씨가 정말 좋습니다.",
    "그녀는 그에게 프로젝트를 도와달라고 부탁했습니다.",
    "알았더라면 더 열심히 했을 텐데요.",
    "레스토랑의 분위기가 특히 매력적이었습니다.",
    "어려운 상황에도 불구하고 그들은 훌륭하게 해냈습니다.",
  ],
  'zh-CN': [
    "今天天气很好。",
    "她请他帮忙做这个项目。",
    "如果我早知道的话，我会更努力的。",
    "餐厅的氛围特别温馨。",
    "尽管情况艰难，他们依然坚持了下来。",
  ],
}

function App() {
  const [language, setLanguage] = useState('en-US')
  const [difficulty, setDifficulty] = useState('medium')
  const [sentenceIndex, setSentenceIndex] = useState(0)
  const [customSentences, setCustomSentences] = useState(null)
  const [generating, setGenerating] = useState(false)
  const [result, setResult] = useState(null)
  const [feedback, setFeedback] = useState('')
  const [loading, setLoading] = useState(false)

  const defaultSentences = SENTENCES_BY_LANGUAGE[language] || SENTENCES_BY_LANGUAGE['en-US']
  const sentences = customSentences || defaultSentences
  const currentSentence = sentences[sentenceIndex % sentences.length]

  const generateSentences = async () => {
    setGenerating(true)
    try {
      const res = await fetch(`${API_URL}/sentences`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ language, difficulty, userId: 'user-1', count: 5 }),
      })
      const data = await res.json()
      if (data.sentences && data.sentences.length > 0) {
        setCustomSentences(data.sentences)
        setSentenceIndex(0)
        setResult(null)
        setFeedback('')
      }
    } catch (err) {
      console.log('Backend not available, using default sentences')
    }
    setGenerating(false)
  }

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
    const next = (sentenceIndex + 1) % sentences.length
    setSentenceIndex(next)
    setResult(null)
    setFeedback('')
  }

  const handleLanguageChange = (e) => {
    setLanguage(e.target.value)
    setSentenceIndex(0)
    setCustomSentences(null)
    setResult(null)
    setFeedback('')
  }

  const selectedLang = LANGUAGES.find(l => l.code === language)

  return (
    <div style={{ maxWidth: 700, margin: '0 auto', padding: 20, fontFamily: 'system-ui' }}>
      <h1>Pronunciation Coach</h1>
      <p style={{ color: '#666' }}>Read the sentence below aloud. Get instant feedback on your pronunciation.</p>

      {/* Language & Difficulty Selector */}
      <div style={{ marginBottom: 20, textAlign: 'center', display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap' }}>
        <div>
          <label style={{ fontSize: 13, color: '#666', display: 'block', marginBottom: 4 }}>Language</label>
          <select
            value={language}
            onChange={handleLanguageChange}
            style={{
              padding: '8px 16px',
              fontSize: 15,
              borderRadius: 8,
              border: '1px solid #d1d5db',
              background: 'white',
              cursor: 'pointer',
            }}
          >
            {LANGUAGES.map(lang => (
              <option key={lang.code} value={lang.code}>
                {lang.flag} {lang.label}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label style={{ fontSize: 13, color: '#666', display: 'block', marginBottom: 4 }}>Difficulty</label>
          <select
            value={difficulty}
            onChange={(e) => { setDifficulty(e.target.value); setCustomSentences(null) }}
            style={{
              padding: '8px 16px',
              fontSize: 15,
              borderRadius: 8,
              border: '1px solid #d1d5db',
              background: 'white',
              cursor: 'pointer',
            }}
          >
            <option value="easy">Easy</option>
            <option value="medium">Medium</option>
            <option value="hard">Hard</option>
          </select>
        </div>
        <div style={{ alignSelf: 'flex-end' }}>
          <button
            onClick={generateSentences}
            disabled={generating}
            style={{
              padding: '8px 16px',
              fontSize: 14,
              borderRadius: 8,
              border: '1px solid #8b5cf6',
              background: generating ? '#e5e7eb' : '#f5f3ff',
              color: '#7c3aed',
              cursor: generating ? 'wait' : 'pointer',
            }}
          >
            {generating ? 'Generating...' : 'Generate New Sentences'}
          </button>
        </div>
      </div>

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

      <Recorder onTranscript={handleTranscript} language={language} />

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
