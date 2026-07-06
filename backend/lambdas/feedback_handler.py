"""
AI Feedback Generator

Uses Amazon Bedrock (Claude) to generate human-readable pronunciation coaching.
"""

import json
import os
import boto3
from botocore.config import Config

REGION = os.environ.get("AWS_REGION", "us-east-1")
MODEL_ID = os.environ.get("BEDROCK_MODEL_ID", "us.anthropic.claude-sonnet-4-20250514")

dynamodb = boto3.resource("dynamodb")
table = dynamodb.Table(os.environ.get("TABLE_NAME", "pronunciation-progress"))


def generate_feedback(expected, transcript, score, mistakes):
    """Call Bedrock to generate pronunciation coaching feedback."""
    config = Config(read_timeout=60)
    bedrock = boto3.client("bedrock-runtime", region_name=REGION, config=config)

    mistakes_text = ""
    for m in mistakes[:5]:
        if m["type"] == "substitution":
            mistakes_text += f'- Word "{m["expected"]}" was heard as "{m["spoken"]}"\n'
        elif m["type"] == "missing":
            mistakes_text += f'- Word "{m["expected"]}" was not detected (skipped or unclear)\n'

    prompt = f"""You are a friendly pronunciation coach helping someone improve their English speaking.

The student was asked to read: "{expected}"

What was transcribed: "{transcript}"

Score: {score}/100

Specific issues detected:
{mistakes_text if mistakes_text else "- No major word-level errors detected"}

Provide 2-3 specific, actionable pronunciation tips. Be encouraging but precise:
- If words were substituted, explain what sound to focus on
- If words were missing, suggest they slow down or emphasize endings
- If the score is high (>80), praise them and suggest advanced improvements
- Reference specific words from their attempt

Keep your response under 100 words. Be warm and conversational, like a supportive tutor."""

    body = json.dumps({
        "anthropic_version": "bedrock-2023-05-31",
        "max_tokens": 200,
        "messages": [{"role": "user", "content": prompt}],
    })

    response = bedrock.invoke_model(modelId=MODEL_ID, body=body)
    result = json.loads(response["body"].read())
    return result["content"][0]["text"]


def handler(event, context):
    """Lambda handler — generates AI feedback for a pronunciation attempt."""
    try:
        body = json.loads(event.get("body", "{}"))
    except json.JSONDecodeError:
        return {"statusCode": 400, "body": json.dumps({"error": "Invalid JSON"})}

    expected = body.get("expected", "")
    transcript = body.get("transcript", "")
    score = body.get("score", 0)
    mistakes = body.get("mistakes", [])
    user_id = body.get("userId", "anonymous")
    session_id = body.get("sessionId", "")

    if not expected or not transcript:
        return {
            "statusCode": 400,
            "body": json.dumps({"error": "expected and transcript are required"}),
        }

    feedback = generate_feedback(expected, transcript, score, mistakes)

    # Update DynamoDB record with feedback
    if session_id and user_id:
        try:
            table.update_item(
                Key={"userId": user_id, "sessionId": session_id},
                UpdateExpression="SET feedback = :f",
                ExpressionAttributeValues={":f": feedback},
            )
        except Exception as e:
            print(f"DynamoDB update error: {e}")

    return {
        "statusCode": 200,
        "headers": {"Content-Type": "application/json", "Access-Control-Allow-Origin": "*"},
        "body": json.dumps({"feedback": feedback}),
    }
