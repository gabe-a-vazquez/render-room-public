"""Parallel processing utilities for concurrent operations."""

import asyncio
import logging
from typing import Tuple, Optional
from PIL import Image

from app.services.product_extraction import extract_product_from_text
from app.services.image_generation import generate_composite_image
from app.models.responses import ProductInfo

logger = logging.getLogger(__name__)


async def process_product_and_generate_image(
    product_description: str,
    product_image: Image.Image,
    environment_image: Image.Image,
    user_prompt: Optional[str] = None,
) -> Tuple[Optional[ProductInfo], Optional[Tuple[str, str]], list]:
    """
    Process product extraction and image generation in parallel.

    Args:
        product_description: Text description or URL of the product
        product_image: Product image (PIL Image)
        environment_image: Room/scene image (PIL Image)
        user_prompt: Optional user instructions for image generation

    Returns:
        Tuple of (product_info, image_result, errors)
        - product_info: ProductInfo object or None if failed
        - image_result: Tuple of (final_url, prompt) or None if failed
        - errors: List of error messages
    """
    errors = []

    logger.info("Starting parallel processing of product extraction and image generation")

    # Create tasks for parallel execution
    product_task = asyncio.create_task(
        _safe_extract_product(product_description, errors)
    )
    image_task = asyncio.create_task(
        _safe_generate_image(
            product_image, product_description, environment_image, user_prompt, errors
        )
    )

    # Wait for both tasks to complete
    product_info, image_result = await asyncio.gather(product_task, image_task)

    logger.info(
        f"Parallel processing completed. "
        f"Product extracted: {product_info is not None}, "
        f"Image generated: {image_result is not None}"
    )

    return product_info, image_result, errors


async def _safe_extract_product(
    product_description: str, errors: list
) -> Optional[ProductInfo]:
    """
    Safely extract product information, catching exceptions.

    Args:
        product_description: Text description or URL
        errors: List to append errors to

    Returns:
        ProductInfo or None if failed
    """
    try:
        return await extract_product_from_text(product_description)
    except Exception as e:
        error_msg = f"Product extraction failed: {str(e)}"
        logger.error(error_msg, exc_info=True)
        errors.append(error_msg)
        return None


async def _safe_generate_image(
    product_image: Image.Image,
    product_description: str,
    environment_image: Image.Image,
    user_prompt: Optional[str],
    errors: list,
) -> Optional[Tuple[str, str]]:
    """
    Safely generate composite image, catching exceptions.

    Args:
        product_image: Product image
        product_description: Product description
        environment_image: Scene image
        user_prompt: Optional user instructions
        errors: List to append errors to

    Returns:
        Tuple of (final_url, prompt) or None if failed
    """
    try:
        return await generate_composite_image(
            product_image, product_description, environment_image, user_prompt
        )
    except Exception as e:
        error_msg = f"Image generation failed: {str(e)}"
        logger.error(error_msg, exc_info=True)
        errors.append(error_msg)
        return None


async def generate_image_only(
    product_image: Image.Image,
    environment_image: Image.Image,
    user_prompt: Optional[str] = None,
) -> Tuple[Optional[Tuple[str, str]], list]:
    """
    Generate composite image only (no product extraction).

    Used when product metadata is already known (e.g., from shopping results).

    Args:
        product_image: Product image (PIL Image)
        environment_image: Room/scene image (PIL Image)
        user_prompt: Optional user instructions for image generation

    Returns:
        Tuple of (image_result, errors)
        - image_result: Tuple of (final_url, prompt) or None if failed
        - errors: List of error messages
    """
    errors = []

    logger.info("Generating image (skipping product extraction)")

    # Generate image using empty product description since we already have metadata
    image_result = await _safe_generate_image(
        product_image, "", environment_image, user_prompt, errors
    )

    logger.info(f"Image generation completed. Success: {image_result is not None}")

    return image_result, errors