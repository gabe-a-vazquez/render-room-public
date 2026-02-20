"""Product processing API routes."""

import logging
import uuid
from datetime import datetime
from fastapi import APIRouter, HTTPException, status

from app.models.requests import ProcessProductRequest
from app.models.responses import (
    ProcessProductResponse,
    ProductInfo,
    GeneratedImageInfo,
)
from app.utils.image_processing import base64_to_image, image_to_bytes
from app.utils.parallel_processor import process_product_and_generate_image
from app.services.supabase_service import (
    upload_to_storage,
    create_or_get_product,
    add_to_cart,
    save_image_generation_record,
    update_workspace_image,
    update_product,
    update_cart_item_quantity,
)
from app.services.product_extraction import extract_product_from_text

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/products", tags=["products"])


@router.post("/extract", response_model=ProductInfo)
async def extract_product(request: dict) -> ProductInfo:
    """
    Extract product information from text or URL.
    Simple endpoint for testing product extraction.
    """
    try:
        text = request.get("text", "")
        if not text:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Missing 'text' field in request body"
            )

        product_info = await extract_product_from_text(text)

        if not product_info:
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="Failed to extract product information"
            )

        return product_info
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error extracting product: {e}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to extract product: {str(e)}"
        )


@router.post("/process", response_model=ProcessProductResponse)
async def process_product(request: ProcessProductRequest) -> ProcessProductResponse:
    """
    Process product extraction and image generation in parallel.

    This endpoint:
    1. Extracts product information from the description/URL
    2. Generates a composite image with the product placed in the scene
    3. Uploads all images to Supabase storage
    4. Saves product to database
    5. Adds item to cart
    6. Records the generation for audit trail

    Both extraction and generation happen in parallel for faster response times.
    """
    try:
        logger.info(
            f"Processing product request for workspace {request.workspace_id}, "
            f"image {request.workspace_image_id}"
        )

        # Convert base64 images to PIL Images
        product_image = base64_to_image(request.product_image)
        environment_image = base64_to_image(request.environment_image)

        # Check if we have pre-extracted product metadata from shopping results
        if request.product_name and request.product_price:
            logger.info(f"Using pre-extracted product metadata: {request.product_name} - ${request.product_price}")
            # Create ProductInfo from provided metadata
            product_info = ProductInfo(
                name=request.product_name,
                price=request.product_price,
                description=request.product_description,
                image_url=None,  # Will be set after upload
                url=request.product_url,
            )
            # Only generate image (skip extraction)
            from app.utils.parallel_processor import generate_image_only
            image_result, errors = await generate_image_only(
                product_image,
                environment_image,
                request.user_prompt,
            )
        else:
            # Step 1: Process product extraction and image generation IN PARALLEL
            product_info, image_result, errors = await process_product_and_generate_image(
                request.product_description,
                product_image,
                environment_image,
                request.user_prompt,
            )

        # Step 2: Upload product image to storage (always, regardless of extraction success)
        product_image_url = None
        try:
            product_image_bytes = image_to_bytes(product_image)
            timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
            product_path = f"{request.workspace_id}/{uuid.uuid4()}_{timestamp}.jpg"

            product_image_url = await upload_to_storage(
                "product-images", product_image_bytes, product_path
            )

            # Update product_info with image URL if extraction succeeded
            if product_info:
                product_info.image_url = product_image_url
        except Exception as e:
            logger.error(f"Failed to upload product image: {e}")
            errors.append(f"Product image upload failed: {str(e)}")

        # Step 3: Upload generated images to storage (if generation succeeded)
        generated_image_info = None
        if image_result:
            try:
                final_url_base64, prompt = image_result

                # Upload final generated image
                final_image = base64_to_image(final_url_base64)
                final_image_bytes = image_to_bytes(final_image)
                timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
                final_path = (
                    f"{request.workspace_id}/generated_{uuid.uuid4()}_{timestamp}.jpg"
                )

                final_image_url = await upload_to_storage(
                    "generated-images", final_image_bytes, final_path
                )

                generated_image_info = GeneratedImageInfo(
                    final_image_url=final_image_url,
                    debug_image_url=None,  # No more debug images
                    generation_prompt=prompt,
                )

                # Update workspace image with new current image
                await update_workspace_image(
                    request.workspace_image_id,
                    final_image_url,
                    f"generated_{timestamp}.jpg",
                )

            except Exception as e:
                logger.error(f"Failed to upload generated images: {e}")
                errors.append(f"Generated image upload failed: {str(e)}")

        # Step 4: Save product to database (always save, even if extraction/generation failed)
        product_id = None
        if product_info:
            # Product extraction succeeded - use extracted info
            try:
                product_id = await create_or_get_product(
                    name=product_info.name,
                    price=product_info.price,
                    description=product_info.description,
                    image_url=product_info.image_url,
                    source_url=product_info.url,
                )
            except Exception as e:
                logger.error(f"Failed to save product: {e}")
                errors.append(f"Product save failed: {str(e)}")
        else:
            # Product extraction failed - create a default editable product
            # This ensures the user's uploaded image is always saved
            try:
                product_id = await create_or_get_product(
                    name="Custom Item",
                    price=0.00,
                    description="Editable item - click to set name and price",
                    image_url=product_image_url,
                    source_url=None,
                )
                # Create a minimal product_info for the response
                product_info = ProductInfo(
                    name="Custom Item",
                    price=0.00,
                    description="Editable item - click to set name and price",
                    image_url=product_image_url,
                    url=None,
                )
            except Exception as e:
                logger.error(f"Failed to create default product: {e}")
                errors.append(f"Default product creation failed: {str(e)}")

        # Step 5: Add to cart (if we have a product)
        cart_item_id = None
        if product_id:
            try:
                cart_item_id = await add_to_cart(
                    user_id=request.user_id,
                    workspace_id=request.workspace_id,
                    workspace_image_id=request.workspace_image_id,
                    product_id=product_id,
                    quantity=1,
                    placement_position=None,  # No placement position needed
                )
            except Exception as e:
                logger.error(f"Failed to add to cart: {e}")
                errors.append(f"Cart addition failed: {str(e)}")

        # Step 6: Save image generation record (if both succeeded)
        if product_id and generated_image_info:
            try:
                await save_image_generation_record(
                    workspace_image_id=request.workspace_image_id,
                    product_id=product_id,
                    original_image_url="",  # Could save original if needed
                    generated_image_url=generated_image_info.final_image_url,
                    debug_image_url=None,  # No debug image
                    generation_prompt=generated_image_info.generation_prompt,
                )
            except Exception as e:
                logger.error(f"Failed to save generation record: {e}")
                errors.append(f"Generation record save failed: {str(e)}")

        # Determine success - we succeed if we created a product (which we always do now)
        success = product_id is not None

        if not success:
            logger.error("Failed to create product - this should not happen")
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail={
                    "message": "Failed to create product",
                    "errors": errors,
                },
            )

        logger.info(
            f"Request completed. Product: {product_info is not None}, "
            f"Image: {generated_image_info is not None}, "
            f"Cart: {cart_item_id is not None}"
        )

        return ProcessProductResponse(
            success=success,
            product=product_info,
            generated_image=generated_image_info,
            cart_item_id=cart_item_id,
            errors=errors,
        )

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Unexpected error processing product: {e}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to process product: {str(e)}",
        )


@router.patch("/cart/{cart_item_id}")
async def update_cart_item(cart_item_id: str, request: dict) -> dict:
    """
    Update a cart item's product details and/or quantity.

    This endpoint allows updating:
    - Product name
    - Product price
    - Product link (source_url)
    - Cart item quantity
    """
    try:
        logger.info(f"Updating cart item {cart_item_id}")

        # Get the cart item to find the product_id
        from app.services.supabase_service import supabase
        cart_response = supabase.table("cart_items").select("product_id").eq("id", cart_item_id).execute()

        if not cart_response.data:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Cart item not found"
            )

        product_id = cart_response.data[0]["product_id"]

        # Update product if any product fields are provided
        product_updates = {}
        if "name" in request:
            product_updates["name"] = request["name"]
        if "price" in request:
            product_updates["price"] = request["price"]
        if "link" in request:
            product_updates["source_url"] = request["link"]

        if product_updates:
            await update_product(
                product_id,
                name=product_updates.get("name"),
                price=product_updates.get("price"),
                source_url=product_updates.get("source_url"),
            )

        # Update quantity if provided
        if "quantity" in request:
            await update_cart_item_quantity(cart_item_id, request["quantity"])

        return {"success": True, "message": "Cart item updated successfully"}

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Failed to update cart item: {e}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to update cart item: {str(e)}"
        )


@router.delete("/cart/{cart_item_id}")
async def delete_cart_item(cart_item_id: str) -> dict:
    """
    Delete a cart item from the database.

    This removes the item from the cart but does not affect the design.
    """
    try:
        logger.info(f"Deleting cart item {cart_item_id}")

        from app.services.supabase_service import supabase

        # Delete the cart item
        delete_response = supabase.table("cart_items").delete().eq("id", cart_item_id).execute()

        if not delete_response.data:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Cart item not found"
            )

        return {"success": True, "message": "Cart item deleted successfully"}

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Failed to delete cart item: {e}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to delete cart item: {str(e)}"
        )