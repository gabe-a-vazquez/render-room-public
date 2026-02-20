"""Response models for API endpoints."""

from typing import Optional, List
from pydantic import BaseModel, Field


class ProductInfo(BaseModel):
    """Extracted product information."""

    name: str
    price: float
    description: Optional[str] = None
    url: Optional[str] = None
    image_url: Optional[str] = None


class GeneratedImageInfo(BaseModel):
    """Information about generated composite image."""

    final_image_url: str
    debug_image_url: Optional[str] = None
    generation_prompt: Optional[str] = None


class ProcessProductResponse(BaseModel):
    """Response from product processing endpoint."""

    success: bool
    product: Optional[ProductInfo] = None
    generated_image: Optional[GeneratedImageInfo] = None
    cart_item_id: Optional[str] = None
    errors: List[str] = Field(default_factory=list)

    @property
    def product_extracted(self) -> bool:
        """Check if product extraction succeeded."""
        return self.product is not None

    @property
    def image_generated(self) -> bool:
        """Check if image generation succeeded."""
        return self.generated_image is not None


class ErrorResponse(BaseModel):
    """Error response model."""

    error: str
    detail: Optional[str] = None
    status_code: int = 500