"""Supabase service for database and storage operations."""

import logging
from typing import Optional
from supabase import create_client, Client

from app.config import settings

logger = logging.getLogger(__name__)

# Initialize Supabase client
supabase: Client = create_client(settings.supabase_url, settings.supabase_service_key)


async def upload_to_storage(
    bucket: str, file_data: bytes, path: str, content_type: str = "image/jpeg"
) -> str:
    """
    Upload a file to Supabase storage.

    Args:
        bucket: Storage bucket name
        file_data: File data as bytes
        path: File path within the bucket
        content_type: MIME type of the file

    Returns:
        Public URL of the uploaded file
    """
    try:
        logger.info(f"Uploading to {bucket}/{path}")

        # Upload file
        response = supabase.storage.from_(bucket).upload(
            path,
            file_data,
            file_options={"content-type": content_type, "upsert": "true"},
        )

        # Get public URL
        public_url = supabase.storage.from_(bucket).get_public_url(path)

        logger.info(f"Upload successful: {public_url}")
        return public_url

    except Exception as e:
        logger.error(f"Failed to upload to storage: {e}", exc_info=True)
        raise


async def create_or_get_product(
    name: str,
    price: float,
    description: Optional[str] = None,
    image_url: Optional[str] = None,
    source_url: Optional[str] = None,
) -> str:
    """
    Create a new product or get existing one by name and price.

    Args:
        name: Product name
        price: Product price
        description: Product description
        image_url: Product image URL
        source_url: Source URL where product was found

    Returns:
        Product UUID
    """
    try:
        # Check if product already exists
        existing = (
            supabase.table("products")
            .select("id")
            .eq("name", name)
            .eq("price", price)
            .execute()
        )

        if existing.data:
            product_id = existing.data[0]["id"]
            logger.info(f"Found existing product: {product_id}")
            return product_id

        # Create new product
        data = {
            "name": name,
            "price": price,
            "description": description,
            "image_url": image_url,
            "source_url": source_url,
            "extracted_from_url": source_url is not None,
        }

        response = supabase.table("products").insert(data).execute()
        product_id = response.data[0]["id"]

        logger.info(f"Created new product: {product_id}")
        return product_id

    except Exception as e:
        logger.error(f"Failed to create/get product: {e}", exc_info=True)
        raise


async def add_to_cart(
    user_id: str,
    workspace_id: str,
    workspace_image_id: str,
    product_id: str,
    quantity: int = 1,
    placement_position: Optional[dict] = None,
) -> str:
    """
    Add item to cart.

    Args:
        user_id: User UUID
        workspace_id: Workspace UUID
        workspace_image_id: Workspace image UUID
        product_id: Product UUID
        quantity: Quantity to add
        placement_position: Position where product was placed (dict with x/y)

    Returns:
        Cart item UUID
    """
    try:
        data = {
            "user_id": user_id,
            "workspace_id": workspace_id,
            "workspace_image_id": workspace_image_id,
            "product_id": product_id,
            "quantity": quantity,
            "placement_position": placement_position,
        }

        response = supabase.table("cart_items").insert(data).execute()
        cart_item_id = response.data[0]["id"]

        logger.info(f"Added to cart: {cart_item_id}")
        return cart_item_id

    except Exception as e:
        logger.error(f"Failed to add to cart: {e}", exc_info=True)
        raise


async def save_image_generation_record(
    workspace_image_id: str,
    product_id: str,
    original_image_url: str,
    generated_image_url: str,
    debug_image_url: Optional[str] = None,
    placement_description: Optional[str] = None,
    generation_prompt: Optional[str] = None,
) -> str:
    """
    Save a record of image generation for audit trail.

    Args:
        workspace_image_id: Workspace image UUID
        product_id: Product UUID
        original_image_url: Original scene image URL
        generated_image_url: Generated composite image URL
        debug_image_url: Debug image with marker URL
        placement_description: Semantic description of placement location
        generation_prompt: Prompt used for generation

    Returns:
        Image generation record UUID
    """
    try:
        data = {
            "workspace_image_id": workspace_image_id,
            "product_id": product_id,
            "original_image_url": original_image_url,
            "generated_image_url": generated_image_url,
            "debug_image_url": debug_image_url,
            "placement_description": placement_description,
            "generation_prompt": generation_prompt,
        }

        response = supabase.table("image_generations").insert(data).execute()
        generation_id = response.data[0]["id"]

        logger.info(f"Saved image generation record: {generation_id}")
        return generation_id

    except Exception as e:
        logger.error(f"Failed to save image generation record: {e}", exc_info=True)
        raise


async def update_workspace_image(
    workspace_image_id: str, current_image_url: str, current_file_name: str
) -> None:
    """
    Update the current image URL for a workspace image.

    Args:
        workspace_image_id: Workspace image UUID
        current_image_url: New current image URL
        current_file_name: New current file name
    """
    try:
        supabase.table("workspace_images").update(
            {
                "current_image_url": current_image_url,
                "current_file_name": current_file_name,
            }
        ).eq("id", workspace_image_id).execute()

        logger.info(f"Updated workspace image: {workspace_image_id}")

    except Exception as e:
        logger.error(f"Failed to update workspace image: {e}", exc_info=True)
        raise


async def update_product(
    product_id: str,
    name: Optional[str] = None,
    price: Optional[float] = None,
    description: Optional[str] = None,
    source_url: Optional[str] = None,
) -> None:
    """
    Update an existing product.

    Args:
        product_id: Product UUID
        name: New product name
        price: New product price
        description: New product description
        source_url: New source URL
    """
    try:
        update_data = {}
        if name is not None:
            update_data["name"] = name
        if price is not None:
            update_data["price"] = price
        if description is not None:
            update_data["description"] = description
        if source_url is not None:
            update_data["source_url"] = source_url

        if update_data:
            supabase.table("products").update(update_data).eq("id", product_id).execute()
            logger.info(f"Updated product: {product_id}")

    except Exception as e:
        logger.error(f"Failed to update product: {e}", exc_info=True)
        raise


async def update_cart_item_quantity(cart_item_id: str, quantity: int) -> None:
    """
    Update the quantity of a cart item.

    Args:
        cart_item_id: Cart item UUID
        quantity: New quantity
    """
    try:
        supabase.table("cart_items").update({"quantity": quantity}).eq(
            "id", cart_item_id
        ).execute()
        logger.info(f"Updated cart item quantity: {cart_item_id}")

    except Exception as e:
        logger.error(f"Failed to update cart item quantity: {e}", exc_info=True)
        raise