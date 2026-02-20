"""Request models for API endpoints."""

from typing import Optional
from pydantic import BaseModel, Field, ConfigDict, field_validator


class ProcessProductRequest(BaseModel):
    """Request to process a product and generate composite image."""

    product_image: str = Field(..., description="Base64-encoded product image")
    product_description: str = Field(
        ..., description="Text description or URL of the product"
    )
    environment_image: str = Field(..., description="Base64-encoded room/scene image")
    user_prompt: Optional[str] = Field(None, description="Optional user instructions for image generation")
    user_id: str = Field(..., description="UUID of the authenticated user")
    workspace_id: str = Field(..., description="UUID of the workspace")
    workspace_image_id: str = Field(..., description="UUID of the workspace image")

    # Optional pre-extracted product metadata (from shopping results)
    product_name: Optional[str] = Field(None, description="Pre-extracted product name")
    product_price: Optional[float] = Field(None, description="Pre-extracted product price")
    product_url: Optional[str] = Field(None, description="Pre-extracted product URL/link")
    product_source: Optional[str] = Field(None, description="Pre-extracted product source/store")

    @field_validator("product_image", "environment_image")
    @classmethod
    def validate_base64_image(cls, v: str) -> str:
        """Validate that the string is a valid base64 image data URL."""
        if not v.startswith("data:image/"):
            raise ValueError("Image must be a base64 data URL starting with 'data:image/'")
        return v