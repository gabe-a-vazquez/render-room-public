"""Image generation service using Google Gemini AI."""

import logging
from typing import Tuple, Optional
from google import genai
from PIL import Image
import os

from app.config import settings
from app.utils.image_processing import (
    resize_image_to_square,
    mark_image,
    crop_to_original_aspect_ratio,
    image_to_base64,
)

logger = logging.getLogger(__name__)

os.environ["GOOGLE_API_KEY"] = settings.google_gen_ai_key
client = genai.Client()


async def generate_semantic_location_description(
    marked_environment_image: Image.Image,
) -> str:
    """
    Generate a semantic description of the marked location using Gemini AI.

    Args:
        marked_environment_image: Environment image with red marker

    Returns:
        Semantic description of the location
    """
    try:
        logger.info("Generating semantic location description...")

        description_prompt = """
You are an expert scene analyst. I will provide you with an image that has a red marker on it.
Your task is to provide a very dense, semantic description of what is at the exact location of the red marker.
Be specific about surfaces, objects, and spatial relationships. This description will be used to guide another AI in placing a new object.

Example semantic descriptions:
- "The product location is on the dark grey fabric of the sofa cushion, in the middle section, slightly to the left of the white throw pillow."
- "The product location is on the light-colored wooden floor, in the patch of sunlight coming from the window, about a foot away from the leg of the brown leather armchair."
- "The product location is on the white marble countertop, just to the right of the stainless steel sink and behind the green potted plant."

On top of the semantic description above, give a rough relative-to-image description.

Example relative-to-image descriptions:
- "The product location is about 10% away from the bottom-left of the image."
- "The product location is about 20% away from the right of the image."

Provide only the two descriptions concatenated in a few sentences.
"""

        response = client.models.generate_content(
            model="gemini-2.5-flash-lite",
            contents=[description_prompt, marked_environment_image]
        )

        description = response.text.strip()
        logger.info(f"Generated description: {description}")

        return description

    except Exception as e:
        logger.error(f"Failed to generate semantic location description: {e}", exc_info=True)
        return "at the specified location."


async def generate_composite_image(
    object_image: Image.Image,
    object_description: str,
    environment_image: Image.Image,
    user_prompt: Optional[str] = None,
) -> Tuple[str, str]:
    """
    Generate a composite image with the product placed in the scene.

    Args:
        object_image: Product image (PIL Image)
        object_description: Description of the product
        environment_image: Room/scene image (PIL Image)
        user_prompt: Optional user instructions for placement/style

    Returns:
        Tuple of (final_image_url, generation_prompt)
    """
    try:
        logger.info("Starting composite image generation...")

        # Get original dimensions
        original_width, original_height = environment_image.size
        logger.info(f"Original dimensions: {original_width}x{original_height}")

        max_dimension = settings.max_image_dimension

        # Step 1: Resize images to square with padding
        logger.info("Resizing images to square...")
        resized_object, _ = resize_image_to_square(object_image, max_dimension)
        resized_environment, original_dims = resize_image_to_square(
            environment_image, max_dimension
        )

        # Step 2: Generate composite image
        logger.info("Generating composite image with Gemini...")

        # Build prompt with optional user instructions
        base_prompt = """Take the product from the first image and naturally place it into the scene from the second image.

Requirements:
- Ignore any black padding/background around the product
- Match the scene's lighting, shadows, and perspective exactly
- Scale the product realistically and appropriately for the scene
- Place it in a natural location that makes visual sense
- The product must be present in the final image"""

        if user_prompt:
            prompt = f"""{base_prompt}

User instructions: {user_prompt}

Return only the final composed image."""
        else:
            prompt = f"""{base_prompt}

Return only the final composed image."""

        response = client.models.generate_content(
            model="gemini-2.5-flash-image",
            contents=[resized_object, resized_environment, prompt]
        )

        # Extract generated image from response
        logger.info("Response received, checking for image data...")

        # Extract image parts from new SDK response format
        image_parts = [
            part.inline_data.data
            for part in response.candidates[0].content.parts
            if part.inline_data
        ]

        if not image_parts:
            raise ValueError("No image data in Gemini response")

        generated_image_data = image_parts[0]
        logger.info(f"Received image data, length: {len(generated_image_data)}")

        # Step 3: Crop back to original aspect ratio
        # Gemini Python SDK returns bytes directly (per official docs)
        logger.info("Cropping to original aspect ratio...")
        from io import BytesIO

        generated_square_image = Image.open(BytesIO(generated_image_data))
        final_image = crop_to_original_aspect_ratio(
            generated_square_image,
            original_width,
            original_height,
            max_dimension,
        )

        final_image_url = image_to_base64(final_image)

        logger.info("Composite image generation completed successfully")
        return final_image_url, prompt

    except Exception as e:
        logger.error(f"Error generating composite image: {e}", exc_info=True)
        raise