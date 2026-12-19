import os, json, re
from typing import Tuple

def local_classify(title: str, category: str, description: str) -> Tuple[str, str, str]:
    text = f"{title} {category} {description}".lower()
    urgent_terms = [
    "no blanket", "no blankets", "homeless", "outside",
    "infant", "baby", "elderly", "emergency", "urgent",
    "urgently", "sick", "freezing", "no shelter",
    "small children", "children", "severe cold",
    "cold weather", "no warm clothes", "without warm clothes",
    "no winter clothes", "no food", "medical needs"
]
    high = any(term in text for term in urgent_terms)
    priority = "High" if high else "Normal"
    reason = ("The description includes a possible vulnerability or immediate shelter/health concern. Please have a human coordinator review it."
              if high else "No immediate-risk phrase was detected. A coordinator should still review the request.")
    labels = {
        "blanket": "Blankets", "quilt": "Blankets", "jacket": "Warm clothing",
        "sweater": "Warm clothing", "coat": "Warm clothing", "food": "Food",
        "medicine": "Health essentials", "socks": "Warm clothing"
    }
    detected = next((v for k, v in labels.items() if k in text), category)
    return detected, priority, reason

def bedrock_classify(title: str, category: str, description: str):
    model_id = os.getenv("BEDROCK_MODEL_ID", "").strip()
    if not model_id:
        return None
    try:
        import boto3
        client = boto3.client("bedrock-runtime", region_name=os.getenv("AWS_REGION", "ap-south-1"))
        prompt = (
            "Classify this winter assistance request. Return ONLY JSON with keys "
            "category, priority (Normal or High), reason. Do not infer facts not stated. "
            "Priority is only a suggestion for human review. "
            f"Title: {title}\nCategory: {category}\nDescription: {description}"
        )
        # Converse API supports current Bedrock chat models.
        response = client.converse(
            modelId=model_id,
            messages=[{"role": "user", "content": [{"text": prompt}]}],
            inferenceConfig={"maxTokens": 250, "temperature": 0.1}
        )
        raw = response["output"]["message"]["content"][0]["text"]
        match = re.search(r"\{.*\}", raw, re.S)
        if not match:
            return None
        data = json.loads(match.group(0))
        priority = "High" if str(data.get("priority", "")).lower() == "high" else "Normal"
        return str(data.get("category", category))[:60], priority, str(data.get("reason", "AI suggestion; human review required."))[:500]
    except Exception:
        return None

def classify_request(title: str, category: str, description: str):
    return bedrock_classify(title, category, description) or local_classify(title, category, description)

def upload_to_s3(file_bytes: bytes, filename: str, content_type: str):
    bucket = os.getenv("S3_BUCKET_NAME", "").strip()
    if not bucket:
        return ""
    import boto3, uuid
    key = f"donations/{uuid.uuid4().hex}-{filename.replace(' ', '-')}"
    client = boto3.client("s3", region_name=os.getenv("AWS_REGION", "ap-south-1"))
    client.put_object(Bucket=bucket, Key=key, Body=file_bytes, ContentType=content_type)
    region = os.getenv("AWS_REGION", "ap-south-1")
    return f"https://{bucket}.s3.{region}.amazonaws.com/{key}"
