"""
Sentence Generator

Uses Amazon Bedrock (Claude) to generate practice sentences tailored to
the user's language, difficulty level, and weak areas.
"""

import json
import os
import boto3
from botocore.config import Config

REGION = os.environ.get("AWS_REGION", "us-east-1")
MODEL_ID = os.environ.get("BEDROCK_MODEL_ID", "us.anthropic.claude-sonnet-4-20250514")

dynamodb = boto3.resource("dynamodb")
table = dynamodb.Table(os.environ.get("TABLE_NAME", "pronunciation-progress"))

LANGUAGE_NAMES = {
    "en-US": "American English",
    "en-GB": "British English",
    "es-US": "Spanish (Latin American)",
    "es-ES": "Spanish (Castilian)",
    "fr-FR": "French",
    "fr-CA": "Canadian French",
    "de-DE": "German",
    "it-IT": "Italian",
    "pt-BR": "Brazilian Portuguese",
    "ja-JP": "Japanese",
    "ko-KR": "Korean",
    "zh-CN": "Mandarin Chinese",
    "zh-HK": "Cantonese",
    "hi-IN": "Hindi",
    "ar-AE": "Gulf Arabic",
    "ru-RU": "Russian",
    "nl-NL": "Dutch",
    "vi-VN": "Vietnamese",
    "th-TH": "Thai",
    "id-ID": "Indonesian",
    "tl-PH": "Tagalog/Filipino",
    "tr-TR": "Turkish",
    "pl-PL": "Polish",
    "sv-SE": "Swedish",
}

DIFFICULTY_DESCRIPTIONS = {
    "easy": "Short (5-8 words), common vocabulary, simple sounds. Suitable for beginners.",
    "medium": "Medium length (8-14 words), includes some challenging consonant clusters or vowel combinations.",
    "hard": "Long (12-20 words), complex vocabulary, tongue twisters, difficult phoneme combinations, or rapid rhythm changes.",
}


def get_user_weak_areas(user_id, language):
    """Fetch the user's recent mistakes to target practice sentences."""
    try:
        response = table.query(
            KeyConditionExpression="userId = :uid",
            ExpressionAttributeValues={":uid": user_id},
            ScanIndexForward=False,
            Limit=10,
        )
        items = response.get("Items", [])

        mistakes = []
        for item in items:
            item_mistakes = json.loads(item.get("mistakes", "[]"))
            for m in item_mistakes:
                if m.get("type") == "substitution":
                    mistakes.append(f'"{m["expected"]}" pronounced as "{m["spoken"]}"')
                elif m.get("type") == "missing":
                    mistakes.append(f'"{m["expected"]}" was skipped/unclear')

        return mistakes[:10]
    except Exception:
        return []


def generate_sentences(language, difficulty, weak_areas=None, count=5):
    """Call Bedrock to generate targeted practice sentences."""
    config = Config(read_timeout=60)
    bedrock = boto3.client("bedrock-runtime", region_name=REGION, config=config)

    lang_name = LANGUAGE_NAMES.get(language, "English")
    diff_desc = DIFFICULTY_DESCRIPTIONS.get(difficulty, DIFFICULTY_DESCRIPTIONS["medium"])

    weak_section = ""
    if weak_areas:
        weak_section = f"""
The student has been struggling with these specific sounds/words recently:
{chr(10).join(f'- {w}' for w in weak_areas[:5])}

Generate sentences that include similar sounds or word patterns to help them practice these weak areas.
"""

    prompt = f"""Generate exactly {count} practice sentences in {lang_name} for pronunciation training.

Difficulty: {difficulty}
{diff_desc}

{weak_section}
Requirements:
- Each sentence should be natural and conversational (something a native speaker would actually say)
- Include a variety of phonemes and sound patterns
- For {difficulty} difficulty, {"use simple common words" if difficulty == "easy" else "include challenging pronunciation patterns"}
- Do NOT include translations or explanations

Respond with ONLY a JSON array of strings, no other text:
["sentence 1", "sentence 2", ...]"""

    body = json.dumps({
        "anthropic_version": "bedrock-2023-05-31",
        "max_tokens": 500,
        "messages": [{"role": "user", "content": prompt}],
    })

    response = bedrock.invoke_model(modelId=MODEL_ID, body=body)
    result = json.loads(response["body"].read())
    text = result["content"][0]["text"]

    # Parse the JSON array
    import re
    match = re.search(r"\[.*\]", text, re.DOTALL)
    if match:
        try:
            sentences = json.loads(match.group(0))
            return sentences[:count]
        except json.JSONDecodeError:
            pass

    # Fallback: split by newlines if JSON parse fails
    lines = [l.strip().strip('"').strip("'") for l in text.strip().split("\n") if l.strip()]
    return lines[:count]


def handler(event, context):
    """Lambda handler — generates practice sentences."""
    try:
        body = json.loads(event.get("body", "{}"))
    except json.JSONDecodeError:
        return {"statusCode": 400, "body": json.dumps({"error": "Invalid JSON"})}

    language = body.get("language", "en-US")
    difficulty = body.get("difficulty", "medium")
    user_id = body.get("userId", "anonymous")
    count = min(body.get("count", 5), 10)

    # Get user's weak areas for targeted practice
    weak_areas = get_user_weak_areas(user_id, language) if user_id != "anonymous" else []

    sentences = generate_sentences(language, difficulty, weak_areas, count)

    return {
        "statusCode": 200,
        "headers": {"Content-Type": "application/json", "Access-Control-Allow-Origin": "*"},
        "body": json.dumps({
            "sentences": sentences,
            "language": language,
            "difficulty": difficulty,
            "targeted": len(weak_areas) > 0,
        }),
    }
