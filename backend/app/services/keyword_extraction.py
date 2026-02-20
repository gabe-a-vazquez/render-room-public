"""Keyword extraction service using Google Gemini AI."""

import logging
from google import genai

from app.config import settings

logger = logging.getLogger(__name__)

# Initialize Gemini client
client = genai.Client(api_key=settings.google_gen_ai_key)


async def extract_shopping_keywords(user_query: str) -> str:
    """
    Extract optimal Google Shopping search keywords from user query using Gemini AI.

    This function uses Gemini to intelligently convert natural language queries
    into optimized search terms for Google Shopping.

    Args:
        user_query: The user's natural language search query

    Returns:
        Optimized search keywords (returns original query if extraction fails)

    Examples:
        "I need a modern leather sofa under $1000" → "modern leather sofa under 1000"
        "show me some nice floor lamps" → "floor lamps"
        "looking for affordable bookshelves" → "affordable bookshelf"
        "find me a coffee table that matches my room" → "coffee table"
    """
    try:
        logger.info(f"Extracting keywords from: {user_query}")

        prompt = f"""Extract optimal Google Shopping search keywords from this user query.
Return ONLY the keywords, nothing else. Optimize for product search.

Rules:
- Remove filler words like "I need", "show me", "looking for", "find me"
- Keep product descriptors (colors, materials, styles, sizes)
- Keep price constraints if mentioned
- Simplify plural/singular appropriately
- Make it concise but descriptive

Examples:
"I need a modern leather sofa under $1000" → "modern leather sofa under 1000"
"show me some nice floor lamps" → "floor lamps"
"looking for affordable bookshelves" → "affordable bookshelf"
"find me a coffee table that matches my room" → "coffee table"
"white marble dining table 6 seater" → "white marble dining table 6 seater"
"cheap outdoor furniture set" → "cheap outdoor furniture set"

User query: "{user_query}"

Keywords:"""

        # Use flash-lite model for fast, cheap keyword extraction
        response = client.models.generate_content(
            model="gemini-2.0-flash-lite",
            contents=prompt,
        )

        keywords = response.text.strip()

        # Fallback to original if response is empty or too long
        if not keywords or len(keywords) > len(user_query) * 2:
            logger.warning(f"Invalid keyword extraction, using original query")
            return user_query

        logger.info(f"Extracted keywords: {keywords}")
        return keywords

    except Exception as e:
        logger.error(f"Error extracting keywords: {e}", exc_info=True)
        # Fallback to original query on error
        return user_query
