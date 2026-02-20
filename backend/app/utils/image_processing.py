"""Image processing utilities."""

import base64
import io
from typing import Tuple
from PIL import Image


def base64_to_image(base64_string: str) -> Image.Image:
    """
    Convert a base64 data URL to a PIL Image.

    Args:
        base64_string: Base64-encoded image data URL (e.g., "data:image/jpeg;base64,...")

    Returns:
        PIL Image object
    """
    # Remove the data URL prefix (e.g., "data:image/jpeg;base64,")
    if "," in base64_string:
        base64_string = base64_string.split(",", 1)[1]

    image_data = base64.b64decode(base64_string)
    return Image.open(io.BytesIO(image_data))


def image_to_base64(image: Image.Image, format: str = "JPEG", quality: int = 95) -> str:
    """
    Convert a PIL Image to a base64 data URL.

    Args:
        image: PIL Image object
        format: Image format (JPEG, PNG, etc.)
        quality: JPEG quality (1-95)

    Returns:
        Base64-encoded data URL string
    """
    buffered = io.BytesIO()

    # Convert RGBA to RGB if saving as JPEG
    if format.upper() == "JPEG" and image.mode == "RGBA":
        rgb_image = Image.new("RGB", image.size, (0, 0, 0))
        rgb_image.paste(image, mask=image.split()[3] if len(image.split()) == 4 else None)
        image = rgb_image

    image.save(buffered, format=format, quality=quality)
    img_str = base64.b64encode(buffered.getvalue()).decode()
    return f"data:image/{format.lower()};base64,{img_str}"


def image_to_bytes(image: Image.Image, format: str = "JPEG", quality: int = 95) -> bytes:
    """
    Convert a PIL Image to bytes.

    Args:
        image: PIL Image object
        format: Image format (JPEG, PNG, etc.)
        quality: JPEG quality (1-95)

    Returns:
        Image as bytes
    """
    buffered = io.BytesIO()

    # Convert RGBA to RGB if saving as JPEG
    if format.upper() == "JPEG" and image.mode == "RGBA":
        rgb_image = Image.new("RGB", image.size, (0, 0, 0))
        rgb_image.paste(image, mask=image.split()[3] if len(image.split()) == 4 else None)
        image = rgb_image

    image.save(buffered, format=format, quality=quality)
    return buffered.getvalue()


def resize_image_to_square(
    image: Image.Image, target_dimension: int = 1024
) -> Tuple[Image.Image, Tuple[int, int]]:
    """
    Resize an image to fit within a square, adding black padding.
    Returns the padded image and original dimensions.

    Args:
        image: PIL Image object
        target_dimension: Target square dimension (default 1024)

    Returns:
        Tuple of (padded_image, (original_width, original_height))
    """
    original_width, original_height = image.size

    # Create a black square canvas
    canvas = Image.new("RGB", (target_dimension, target_dimension), (0, 0, 0))

    # Calculate new dimensions maintaining aspect ratio
    aspect_ratio = original_width / original_height
    if aspect_ratio > 1:
        # Landscape
        new_width = target_dimension
        new_height = int(target_dimension / aspect_ratio)
    else:
        # Portrait or square
        new_height = target_dimension
        new_width = int(target_dimension * aspect_ratio)

    # Resize the image
    resized_image = image.resize((new_width, new_height), Image.Resampling.LANCZOS)

    # Calculate position to center the image
    x = (target_dimension - new_width) // 2
    y = (target_dimension - new_height) // 2

    # Paste the resized image onto the canvas
    canvas.paste(resized_image, (x, y))

    return canvas, (original_width, original_height)


def crop_to_original_aspect_ratio(
    square_image: Image.Image,
    original_width: int,
    original_height: int,
    square_dimension: int = 1024,
) -> Image.Image:
    """
    Crop a square image back to its original aspect ratio.

    Args:
        square_image: Padded square image
        original_width: Original image width
        original_height: Original image height
        square_dimension: Square dimension used for padding

    Returns:
        Cropped image with original aspect ratio
    """
    aspect_ratio = original_width / original_height

    # Calculate the content dimensions within the square
    if aspect_ratio > 1:
        # Landscape
        content_width = square_dimension
        content_height = int(square_dimension / aspect_ratio)
    else:
        # Portrait or square
        content_height = square_dimension
        content_width = int(square_dimension * aspect_ratio)

    # Calculate the offset of the content area
    x = (square_dimension - content_width) // 2
    y = (square_dimension - content_height) // 2

    # Crop the image
    return square_image.crop((x, y, x + content_width, y + content_height))


def mark_image(
    image: Image.Image,
    x_percent: float,
    y_percent: float,
    original_dimensions: Tuple[int, int],
    square_dimension: int = 1024,
) -> Image.Image:
    """
    Draw a red marker on an image at the specified position.

    Args:
        image: Padded square image
        x_percent: X position as percentage (0-100)
        y_percent: Y position as percentage (0-100)
        original_dimensions: Tuple of (original_width, original_height)
        square_dimension: Square dimension used for padding

    Returns:
        Image with red marker
    """
    from PIL import ImageDraw

    # Make a copy to avoid modifying the original
    marked_image = image.copy()
    draw = ImageDraw.Draw(marked_image)

    # Calculate content area dimensions
    original_width, original_height = original_dimensions
    aspect_ratio = original_width / original_height

    if aspect_ratio > 1:
        # Landscape
        content_width = square_dimension
        content_height = int(square_dimension / aspect_ratio)
    else:
        # Portrait or square
        content_height = square_dimension
        content_width = int(square_dimension * aspect_ratio)

    # Calculate offset of content area
    offset_x = (square_dimension - content_width) // 2
    offset_y = (square_dimension - content_height) // 2

    # Calculate marker position relative to content
    marker_x_in_content = (x_percent / 100) * content_width
    marker_y_in_content = (y_percent / 100) * content_height

    # Final position on canvas
    final_marker_x = offset_x + marker_x_in_content
    final_marker_y = offset_y + marker_y_in_content

    # Calculate marker radius proportional to image size
    marker_radius = max(5, min(square_dimension, square_dimension) * 0.015)

    # Draw red circle with white outline
    draw.ellipse(
        [
            (final_marker_x - marker_radius, final_marker_y - marker_radius),
            (final_marker_x + marker_radius, final_marker_y + marker_radius),
        ],
        fill="red",
        outline="white",
        width=int(marker_radius * 0.2),
    )

    return marked_image