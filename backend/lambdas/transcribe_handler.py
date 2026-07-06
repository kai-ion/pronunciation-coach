"""
Transcribe Streaming Handler

Handles WebSocket connections for real-time audio transcription.
Receives audio chunks from the client, streams to Amazon Transcribe,
and returns partial/final transcripts back via WebSocket.
"""

import json
import os
import boto3
import base64
from datetime import datetime

s3 = boto3.client("s3")
AUDIO_BUCKET = os.environ.get("AUDIO_BUCKET", "")


def handler(event, context):
    """
    WebSocket Lambda handler.

    Routes:
    - $connect: Client connects (no-op, return 200)
    - $disconnect: Client disconnects (save audio if buffered)
    - $default: Receives audio chunks or control messages

    For the MVP, we use a simpler approach:
    The frontend calls Transcribe directly using temporary credentials
    (via Cognito or a pre-signed session), and this Lambda handles
    saving the final audio + metadata.

    For production: this Lambda would proxy the WebSocket stream
    to Transcribe Streaming API using the async event stream.
    """
    route_key = event.get("requestContext", {}).get("routeKey", "$default")
    connection_id = event.get("requestContext", {}).get("connectionId", "")

    if route_key == "$connect":
        print(f"Client connected: {connection_id}")
        return {"statusCode": 200}

    elif route_key == "$disconnect":
        print(f"Client disconnected: {connection_id}")
        return {"statusCode": 200}

    elif route_key == "$default":
        body = event.get("body", "{}")
        try:
            data = json.loads(body)
        except json.JSONDecodeError:
            return {"statusCode": 400, "body": "Invalid JSON"}

        action = data.get("action", "")

        if action == "save_audio":
            audio_base64 = data.get("audio", "")
            user_id = data.get("userId", "anonymous")
            session_id = data.get("sessionId", datetime.utcnow().strftime("%Y%m%d-%H%M%S"))

            if audio_base64 and AUDIO_BUCKET:
                audio_bytes = base64.b64decode(audio_base64)
                key = f"recordings/{user_id}/{session_id}.webm"
                s3.put_object(Bucket=AUDIO_BUCKET, Key=key, Body=audio_bytes, ContentType="audio/webm")
                return {
                    "statusCode": 200,
                    "body": json.dumps({"audioKey": key}),
                }

        elif action == "get_transcribe_config":
            return {
                "statusCode": 200,
                "body": json.dumps({
                    "region": os.environ.get("AWS_REGION", "us-east-1"),
                    "languageCode": "en-US",
                    "mediaSampleRateHertz": 16000,
                    "mediaEncoding": "pcm",
                }),
            }

    return {"statusCode": 200}
