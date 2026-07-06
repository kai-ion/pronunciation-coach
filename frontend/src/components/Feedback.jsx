import React from 'react'

function Feedback({ result, feedback }) {
  if (!result) return null

  const { score, components, mistakes } = result
  const scoreColor = score >= 80 ? '#10b981' : score >= 60 ? '#f59e0b' : '#ef4444'

  return (
    <div style={{ marginTop: 24 }}>
      {/* Score circle */}
      <div style={{ textAlign: 'center', marginBottom: 20 }}>
        <div style={{
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          width: 100,
          height: 100,
          borderRadius: '50%',
          border: `4px solid ${scoreColor}`,
          fontSize: 32,
          fontWeight: 'bold',
          color: scoreColor,
        }}>
          {Math.round(score)}
        </div>
        <p style={{ color: '#666', marginTop: 8 }}>
          {score >= 80 ? 'Excellent!' : score >= 60 ? 'Good effort!' : 'Keep practicing!'}
        </p>
      </div>

      {/* Component breakdown */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: '1fr 1fr',
        gap: 8,
        marginBottom: 20,
      }}>
        {Object.entries(components).map(([key, value]) => (
          <div key={key} style={{
            padding: 8,
            background: '#f9fafb',
            borderRadius: 6,
            fontSize: 13,
          }}>
            <span style={{ color: '#666' }}>{formatLabel(key)}: </span>
            <strong>{value}%</strong>
          </div>
        ))}
      </div>

      {/* Mistakes */}
      {mistakes && mistakes.length > 0 && (
        <div style={{ marginBottom: 20 }}>
          <h3 style={{ fontSize: 16, marginBottom: 8 }}>Words to work on:</h3>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {mistakes.map((m, i) => (
              <span key={i} style={{
                padding: '4px 10px',
                borderRadius: 4,
                background: m.type === 'missing' ? '#fef2f2' : '#fffbeb',
                border: `1px solid ${m.type === 'missing' ? '#fecaca' : '#fed7aa'}`,
                fontSize: 13,
              }}>
                {m.type === 'missing'
                  ? `"${m.expected}" (missed)`
                  : `"${m.expected}" → "${m.spoken}"`}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* AI Feedback */}
      {feedback && (
        <div style={{
          padding: 16,
          background: '#f0fdf4',
          borderLeft: '4px solid #10b981',
          borderRadius: 8,
          lineHeight: 1.6,
        }}>
          <h3 style={{ fontSize: 14, color: '#065f46', marginTop: 0 }}>Coach's Feedback:</h3>
          <p style={{ margin: 0, color: '#333' }}>{feedback}</p>
        </div>
      )}
    </div>
  )
}

function formatLabel(key) {
  return key.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase())
}

export default Feedback
