"""
Pronunciation Scoring Engine

Compares expected sentence with Transcribe output to compute a pronunciation score.
"""

import json
import os
import re
import boto3
from datetime import datetime
from difflib import SequenceMatcher

dynamodb = boto3.resource("dynamodb")
table = dynamodb.Table(os.environ.get("TABLE_NAME", "pronunciation-progress"))

FILLER_WORDS = {"um", "uh", "er", "ah", "like", "you know", "so"}


def normalize_text(text):
    """Lowercase, strip punctuation, collapse whitespace."""
    text = text.lower().strip()
    text = re.sub(r"[^\w\s]", "", text)
    text = re.sub(r"\s+", " ", text)
    return text


def word_match_score(expected_words, spoken_words):
    """Score based on how many expected words were spoken correctly."""
    if not expected_words:
        return 0.0

    matcher = SequenceMatcher(None, expected_words, spoken_words)
    matches = sum(block.size for block in matcher.get_matching_blocks())
    return matches / len(expected_words)


def confidence_score(word_confidences):
    """Average confidence from Transcribe's per-word scores."""
    if not word_confidences:
        return 0.5
    return sum(word_confidences) / len(word_confidences)


def filler_penalty(spoken_words):
    """Penalize filler words (um, uh, etc.)."""
    filler_count = sum(1 for w in spoken_words if w in FILLER_WORDS)
    return max(0, 1.0 - (filler_count * 0.05))


def speaking_rate_score(word_count, duration_seconds, target_wpm=130):
    """Score based on speaking rate vs target (130 WPM is natural English)."""
    if duration_seconds <= 0:
        return 0.5
    actual_wpm = (word_count / duration_seconds) * 60
    deviation = abs(actual_wpm - target_wpm) / target_wpm
    return max(0, 1.0 - deviation)


def compute_score(expected, transcript, word_confidences=None, duration_seconds=0):
    """Compute composite pronunciation score (0-100)."""
    expected_words = normalize_text(expected).split()
    spoken_words = normalize_text(transcript).split()

    # Component scores (0-1 each)
    match = word_match_score(expected_words, spoken_words)
    conf = confidence_score(word_confidences or [])
    filler = filler_penalty(spoken_words)
    rate = speaking_rate_score(len(spoken_words), duration_seconds) if duration_seconds > 0 else 0.7

    # Weighted composite
    score = (
        match * 40 +      # Word accuracy (40%)
        conf * 30 +       # Transcribe confidence (30%)
        filler * 15 +     # No fillers (15%)
        rate * 15          # Speaking rate (15%)
    )

    # Identify specific mistakes
    mistakes = []
    for i, word in enumerate(expected_words):
        if i < len(spoken_words):
            if spoken_words[i] != word:
                mistakes.append({
                    "expected": word,
                    "spoken": spoken_words[i],
                    "position": i,
                    "type": "substitution",
                })
        else:
            mistakes.append({
                "expected": word,
                "spoken": "",
                "position": i,
                "type": "missing",
            })

    return {
        "score": round(score, 1),
        "components": {
            "word_match": round(match * 100, 1),
            "confidence": round(conf * 100, 1),
            "filler_penalty": round(filler * 100, 1),
            "speaking_rate": round(rate * 100, 1),
        },
        "mistakes": mistakes[:10],
    }


def handler(event, context):
    """Lambda handler — receives expected + transcript, returns score."""
    try:
        body = json.loads(event.get("body", "{}"))
    except json.JSONDecodeError:
        return {"statusCode": 400, "body": json.dumps({"error": "Invalid JSON"})}

    expected = body.get("expected", "")
    transcript = body.get("transcript", "")
    word_confidences = body.get("wordConfidences", [])
    duration = body.get("durationSeconds", 0)
    user_id = body.get("userId", "anonymous")

    if not expected or not transcript:
        return {
            "statusCode": 400,
            "body": json.dumps({"error": "expected and transcript are required"}),
        }

    result = compute_score(expected, transcript, word_confidences, duration)

    # Save to DynamoDB
    session_id = datetime.utcnow().strftime("%Y%m%d-%H%M%S")
    try:
        table.put_item(Item={
            "userId": user_id,
            "sessionId": session_id,
            "sentence": expected,
            "transcript": transcript,
            "score": int(result["score"]),
            "mistakes": json.dumps(result["mistakes"]),
            "createdAt": datetime.utcnow().isoformat(),
        })
    except Exception as e:
        print(f"DynamoDB write error: {e}")

    return {
        "statusCode": 200,
        "headers": {"Content-Type": "application/json", "Access-Control-Allow-Origin": "*"},
        "body": json.dumps(result),
    }
