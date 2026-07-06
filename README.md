# Pronunciation Coach

AI-powered pronunciation training app. Users read sentences aloud, get real-time feedback on pronunciation accuracy, and track improvement over time.

## Architecture

```
User reads sentence aloud
→ React app streams audio via WebSocket
→ Amazon Transcribe Streaming returns text + word confidence
→ Lambda compares expected vs spoken (scoring engine)
→ Amazon Bedrock generates human-readable pronunciation feedback
→ Score saved to DynamoDB
→ UI shows mistakes, confidence scores, and improvement tips
→ (Optional) Amazon Polly speaks the correct pronunciation back
```

## Tech Stack

| Layer | Service |
|-------|---------|
| Frontend | React (Vite), Web Audio API, WebSocket |
| Real-time STT | Amazon Transcribe Streaming |
| Scoring | Lambda (Python) — word-level comparison |
| AI Feedback | Amazon Bedrock (Claude) |
| Voice Reply | Amazon Polly (optional) |
| Storage | S3 (audio clips), DynamoDB (scores, progress) |
| API | API Gateway (REST + WebSocket) |
| Infra | AWS SAM (Infrastructure as Code) |

## Project Structure

```
pronunciation-coach/
├── frontend/           React app (Vite)
│   ├── src/
│   │   ├── App.jsx
│   │   ├── components/
│   │   │   ├── Recorder.jsx      Mic recording + streaming
│   │   │   ├── Feedback.jsx      Display pronunciation feedback
│   │   │   └── Progress.jsx      User progress/history
│   │   └── utils/
│   │       └── websocket.js      WebSocket connection to backend
│   └── package.json
├── backend/
│   └── lambdas/
│       ├── transcribe_handler.py  WebSocket → Transcribe streaming
│       ├── score_handler.py       Compare expected vs spoken
│       ├── feedback_handler.py    Bedrock generates feedback
│       └── polly_handler.py       Text-to-speech (optional)
├── infra/
│   └── template.yaml             SAM template (all AWS resources)
├── scripts/
│   └── test_local.py             Test with sample audio
└── README.md
```

## Setup

### Prerequisites
- Node.js 18+
- Python 3.11+
- AWS CLI configured
- AWS SAM CLI

### Deploy Backend
```bash
cd infra
sam build
sam deploy --guided
```

### Run Frontend
```bash
cd frontend
npm install
npm run dev
```

## Scoring Algorithm

1. **Word Match** — Levenshtein distance between expected and transcribed words
2. **Confidence** — Transcribe's per-word confidence score (0-1)
3. **Completeness** — % of expected words successfully spoken
4. **Filler Detection** — Count of "um", "uh", pauses
5. **Timing** — Speaking rate (words per minute) vs target

Final score = weighted composite (0-100)

## Bedrock Feedback Prompt

The AI generates specific, actionable pronunciation tips:
- "You dropped the final 'd' sound in 'worked' — try emphasizing the ending"
- "Great clarity on 'beautiful' — your vowel sounds are improving"
- "Try slowing down between 'asked' and 'them' — the consonant cluster is getting merged"

## DynamoDB Schema

**Table: UserProgress**
| Key | Type | Description |
|-----|------|-------------|
| userId (PK) | String | User identifier |
| sessionId (SK) | String | Timestamp-based session ID |
| sentence | String | What they were asked to read |
| transcript | String | What Transcribe heard |
| score | Number | 0-100 composite score |
| feedback | String | Bedrock-generated tips |
| audioKey | String | S3 key for the recording |
| createdAt | String | ISO timestamp |
