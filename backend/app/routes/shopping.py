"""Shopping routes for SerpApi integration."""

import logging
import base64
from typing import List, Optional
from fastapi import APIRouter, HTTPException, Query
from fastapi.responses import Response
import httpx

from app.config import settings
from app.services.keyword_extraction import extract_shopping_keywords

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/shopping", tags=["shopping"])


@router.get("/search")
async def search_google_shopping(
    q: str = Query(..., description="Search query"),
    num: int = Query(20, description="Number of results", le=100),
    location: str = Query("United States", description="Location for search"),
):
    """
    Proxy endpoint for Google Shopping search via SerpApi.

    This endpoint proxies requests to SerpApi to avoid CORS issues
    when calling from the frontend.
    """
    serpapi_key = settings.serpapi_key

    if not serpapi_key:
        logger.error("SerpApi key not configured")
        raise HTTPException(
            status_code=500,
            detail="SerpApi key not configured. Please add SERPAPI_KEY to backend .env file."
        )

    try:
        # Extract optimized keywords using Gemini
        optimized_keywords = await extract_shopping_keywords(q)
        logger.info(f"Original query: '{q}' → Optimized: '{optimized_keywords}'")

        # Build SerpApi request with optimized keywords
        params = {
            "engine": "google_shopping",
            "q": optimized_keywords,
            "api_key": serpapi_key,
            "location": location,
            "gl": "us",
            "hl": "en",
            "num": str(num),
        }

        logger.info(f"Searching Google Shopping for: {optimized_keywords}")

        # Make request to SerpApi
        async with httpx.AsyncClient(timeout=30.0) as client:
            response = await client.get(
                "https://serpapi.com/search",
                params=params
            )

            response.raise_for_status()
            data = response.json()

        # Check for API errors
        if "error" in data:
            logger.error(f"SerpApi error: {data['error']}")
            raise HTTPException(status_code=400, detail=data["error"])

        # Parse shopping results
        shopping_results = data.get("shopping_results", [])

        products = []
        for item in shopping_results:
            # Extract price (handle various formats)
            price_str = item.get("extracted_price") or item.get("price") or "0"
            try:
                price = float(price_str) if isinstance(price_str, (int, float)) else float(str(price_str).replace(',', '').replace('$', ''))
            except (ValueError, TypeError):
                price = 0.0

            # Only include products with images and valid prices
            if item.get("thumbnail") or item.get("image"):
                if price > 0:
                    products.append({
                        "title": item.get("title", "Unknown Product"),
                        "price": price,
                        "currency": item.get("currency", "USD"),
                        "image": item.get("thumbnail") or item.get("image", ""),
                        "link": item.get("link") or item.get("product_link", ""),
                        "source": item.get("source", "Unknown Store"),
                        "rating": item.get("rating"),
                        "reviews": item.get("reviews"),
                        "delivery": item.get("delivery"),
                    })

        logger.info(f"Found {len(products)} products for query: {q}")

        return {
            "success": True,
            "products": products,
            "searchQuery": optimized_keywords,  # Return optimized keywords
            "originalQuery": q,  # Also return original for reference
            "total": len(products),
        }

    except httpx.HTTPStatusError as e:
        logger.error(f"SerpApi HTTP error: {e.response.status_code} - {e.response.text}")
        raise HTTPException(
            status_code=e.response.status_code,
            detail=f"SerpApi request failed: {e.response.text}"
        )
    except httpx.RequestError as e:
        logger.error(f"SerpApi request error: {str(e)}")
        raise HTTPException(
            status_code=500,
            detail=f"Failed to connect to SerpApi: {str(e)}"
        )
    except Exception as e:
        logger.error(f"Unexpected error in shopping search: {str(e)}")
        raise HTTPException(
            status_code=500,
            detail=f"An unexpected error occurred: {str(e)}"
        )


@router.get("/image-to-base64")
async def image_to_base64(
    url: str = Query(..., description="Image URL to convert to base64"),
):
    """
    Proxy endpoint to fetch an image and convert it to base64.

    This solves CORS issues when converting third-party images to base64.
    """
    try:
        logger.info(f"Fetching image from URL: {url}")

        # Fetch the image
        async with httpx.AsyncClient(timeout=10.0) as client:
            response = await client.get(url)
            response.raise_for_status()

            # Get content type
            content_type = response.headers.get("content-type", "image/jpeg")

            # Convert to base64
            image_bytes = response.content
            base64_string = base64.b64encode(image_bytes).decode("utf-8")

            # Return as data URL
            data_url = f"data:{content_type};base64,{base64_string}"

            logger.info(f"Successfully converted image to base64 (size: {len(image_bytes)} bytes)")

            return {
                "success": True,
                "data_url": data_url,
                "content_type": content_type,
                "size_bytes": len(image_bytes),
            }

    except httpx.HTTPStatusError as e:
        logger.error(f"Failed to fetch image: {e.response.status_code}")
        raise HTTPException(
            status_code=e.response.status_code,
            detail=f"Failed to fetch image: {e.response.text}"
        )
    except httpx.RequestError as e:
        logger.error(f"Request error fetching image: {str(e)}")
        raise HTTPException(
            status_code=500,
            detail=f"Failed to connect to image URL: {str(e)}"
        )
    except Exception as e:
        logger.error(f"Unexpected error converting image: {str(e)}")
        raise HTTPException(
            status_code=500,
            detail=f"An unexpected error occurred: {str(e)}"
        )
