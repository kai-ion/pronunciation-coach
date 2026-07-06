"""
Polly Handler — Text-to-Speech

Generates correct pronunciation audio so the user can hear how a word/sentence
should sound. Uses Amazon Polly with neural voices for natural-sounding speech.
"""

import json
import os
import base64
import boto3

polly = boto3.client("polly", region_name=os.environ.get("AWS_REGION", "us-east-1"))
s3 = boto3.client("s3")
AUDIO_BUCKET = os.environ.get("AUDIO_BUCKET", "")


def handler(event, context):
    """Generate speech audio for a given text."""
    try:
        body = json.loads(event.get("body", "{}"))
    except json.JSONDecodeError:
        return {"statusCode": 400, "body": json.dumps({"error": "Invalid JSON"})}

    text = body.get("text", "")
    voice_id = body.get("voiceId", "Matthew")
    slow = body.get("slow", False)

    if not text:
        return {"statusCode": 400, "body": json.dumps({"error": "text is required"})}

    # Use SSML for slow speech if requested
    if slow:
        ssml_text = f'<speak><prosody rate="slow">{text}</prosody></speak>'
        text_type = "ssml"
    else:
        ssml_text = text
        text_type = "text"

    try:
        response = polly.synthesize_speech(
            Text=ssml_text,
            TextType=text_type,
            OutputFormat="mp3",
            VoiceId=voice_id,
            Engine="neural",
        )

        audio_bytes = response["AudioStream"].read()
        audio_base64 = base64.b64encode(audio_bytes).decode("utf-8")

        return {
            "statusCode": 200,
            "headers": {"Content-Type": "application/json", "Access-Control-Allow-Origin": "*"},
            "body": json.dumps({
                "audio": audio_base64,
                "contentType": "audio/mpeg",
            }),
        }

    except Exception as e:
        return {
            "statusCode": 500,
            "body": json.dumps({"error": str(e)}),
        }
