"""Product extraction service using Google Gemini AI."""

import logging
import json
import re
from typing import Optional
from google import genai

from app.config import settings
from app.models.responses import ProductInfo

logger = logging.getLogger(__name__)

# Initialize Gemini client
client = genai.Client(api_key=settings.google_gen_ai_key)


async def extract_product_from_text(text: str) -> Optional[ProductInfo]:
    """
    Extract product information from text (description or URL) using Gemini AI.

    Args:
        text: Product description or URL

    Returns:
        ProductInfo object or None if extraction fails
    """
    try:
        logger.info(f"Extracting product info from text: {text[:100]}...")

        prompt = f"""Analyze the following text and extract any product information. If there's a URL, fetch product details from it. If no URL, extract any product details mentioned in the text.

Text: "{text}"

Return a JSON object with this structure:
{{
  "url": "extracted URL or null",
  "name": "product name",
  "price": number (price in USD, estimate if not provided),
  "description": "product description"
}}

Examples:
- "I love this chair https://amazon.com/chair123" → Extract URL and fetch product details
- "Looking for a blue velvet sofa under $500" → {{"url": null, "name": "Blue velvet sofa", "price": 450, "description": "Blue velvet sofa under $500"}}
- "Check out wayfair.com/lamp456" → Extract URL and fetch details

Return only the JSON object, no additional text."""

        # Generate content with URL context tool (always enabled like frontend)
        response = client.models.generate_content(
            model="gemini-2.5-flash",
            contents=prompt,
            config={
                "tools": [{"url_context": {}}],
            },
        )

        response_text = response.text
        logger.debug(f"Gemini response: {response_text}")

        # Extract JSON from response
        json_match = re.search(r"\{[\s\S]*\}", response_text)
        if not json_match:
            logger.warning("No JSON found in Gemini response")
            return None

        product_data = json.loads(json_match.group(0))

        return ProductInfo(
            name=product_data.get("name", "Custom Product"),
            price=float(product_data.get("price", 99.99)),
            description=product_data.get("description"),
            url=product_data.get("url"),
        )

    except Exception as e:
        logger.error(f"Error extracting product info: {e}", exc_info=True)
        return None