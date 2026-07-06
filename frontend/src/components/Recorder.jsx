import React, { useState, useRef } from 'react'

/**
 * Recorder component — handles microphone access, recording, and
 * sends audio to Amazon Transcribe for real-time transcription.
 *
 * For the MVP, we record the full audio clip, then send it to Transcribe
 * via the backend. For v2, we'll stream audio in real-time via WebSocket.
 */
function Recorder({ onTranscript, language = 'en-US' }) {
  const [recording, setRecording] = useState(false)
  const [transcript, setTranscript] = useState('')
  const mediaRecorderRef = useRef(null)
  const chunksRef = useRef([])
  const startTimeRef = useRef(null)

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      const mediaRecorder = new MediaRecorder(stream, { mimeType: 'audio/webm' })
      mediaRecorderRef.current = mediaRecorder
      chunksRef.current = []
      startTimeRef.current = Date.now()

      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data)
      }

      mediaRecorder.onstop = async () => {
        const blob = new Blob(chunksRef.current, { type: 'audio/webm' })
        const duration = (Date.now() - startTimeRef.current) / 1000
        stream.getTracks().forEach(track => track.stop())

        // For MVP: use Web Speech API for transcription (free, client-side)
        // For production: send to backend → Transcribe
        const text = await transcribeWithWebSpeech()
        if (text) {
          setTranscript(text)
          onTranscript(text, [], duration)
        }
      }

      mediaRecorder.start()
      setRecording(true)
      setTranscript('')

      // Also start Web Speech API recognition in parallel
      startSpeechRecognition()
    } catch (err) {
      alert('Microphone access denied. Please allow microphone access to use this app.')
    }
  }

  const stopRecording = () => {
    if (mediaRecorderRef.current && recording) {
      mediaRecorderRef.current.stop()
      setRecording(false)
      stopSpeechRecognition()
    }
  }

  // Web Speech API (free, runs in browser)
  const recognitionRef = useRef(null)
  const speechResultRef = useRef('')

  const startSpeechRecognition = () => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition
    if (!SpeechRecognition) {
      console.warn('Web Speech API not supported in this browser')
      return
    }

    const recognition = new SpeechRecognition()
    recognition.continuous = true
    recognition.interimResults = true
    recognition.lang = language

    recognition.onresult = (event) => {
      let finalTranscript = ''
      for (let i = 0; i < event.results.length; i++) {
        if (event.results[i].isFinal) {
          finalTranscript += event.results[i][0].transcript
        }
      }
      if (finalTranscript) {
        speechResultRef.current = finalTranscript
        setTranscript(finalTranscript)
      }
    }

    recognition.onerror = (event) => {
      console.error('Speech recognition error:', event.error)
    }

    recognition.start()
    recognitionRef.current = recognition
  }

  const stopSpeechRecognition = () => {
    if (recognitionRef.current) {
      recognitionRef.current.stop()
    }
  }

  const transcribeWithWebSpeech = () => {
    return new Promise((resolve) => {
      // Give a small delay for final results to come in
      setTimeout(() => {
        resolve(speechResultRef.current)
      }, 500)
    })
  }

  return (
    <div style={{ textAlign: 'center', marginBottom: 24 }}>
      <button
        onClick={recording ? stopRecording : startRecording}
        style={{
          padding: '16px 40px',
          fontSize: 18,
          borderRadius: 50,
          border: 'none',
          background: recording ? '#ef4444' : '#3b82f6',
          color: 'white',
          cursor: 'pointer',
          transition: 'all 0.2s',
          boxShadow: recording ? '0 0 0 4px rgba(239,68,68,0.3)' : 'none',
        }}
      >
        {recording ? '⏹ Stop Recording' : '🎤 Start Speaking'}
      </button>

      {recording && (
        <p style={{ color: '#ef4444', marginTop: 12, animation: 'pulse 1.5s infinite' }}>
          Recording... speak now
        </p>
      )}

      {transcript && !recording && (
        <div style={{
          marginTop: 16,
          padding: 12,
          background: '#f9fafb',
          borderRadius: 8,
          border: '1px solid #e5e7eb',
        }}>
          <p style={{ margin: 0, color: '#666', fontSize: 12 }}>What we heard:</p>
          <p style={{ margin: '4px 0 0', fontSize: 16 }}>{transcript}</p>
        </div>
      )}
    </div>
  )
}

export default Recorder
