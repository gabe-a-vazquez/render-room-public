/**
 * Backend API service for communicating with FastAPI backend.
 */

const API_URL = import.meta.env.API_URL || "http://localhost:8000";

export interface ProcessProductRequest {
  product_image: string; // Base64 data URL
  product_description: string;
  environment_image: string; // Base64 data URL
  user_prompt?: string; // Optional user instructions for generation
  user_id: string;
  workspace_id: string;
  workspace_image_id: string;
}

export interface ProductInfo {
  name: string;
  price: number;
  description?: string;
  url?: string;
  image_url?: string;
}

export interface GeneratedImageInfo {
  final_image_url: string;
  debug_image_url?: string;
  generation_prompt?: string;
}

export interface ProcessProductResponse {
  success: boolean;
  product?: ProductInfo;
  generated_image?: GeneratedImageInfo;
  cart_item_id?: string;
  errors: string[];
}

/**
 * Process product extraction and image generation on the backend.
 * Both operations run in parallel for faster response times.
 */
export const processProduct = async (
  request: ProcessProductRequest,
  signal?: AbortSignal
): Promise<ProcessProductResponse> => {
  try {
    console.log("Sending request to backend API...");

    const response = await fetch(`${API_URL}/api/products/process`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(request),
      signal,
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      const errorMessage =
        typeof errorData.detail === "string"
          ? errorData.detail
          : errorData.detail?.message ||
            JSON.stringify(errorData.detail) ||
            `Backend API error: ${response.status}`;
      throw new Error(errorMessage);
    }

    const data: ProcessProductResponse = await response.json();
    console.log("Backend API response:", data);

    return data;
  } catch (error) {
    console.error("Error calling backend API:", error);
    throw error;
  }
};

/**
 * Health check for backend API.
 */
export const checkBackendHealth = async (): Promise<boolean> => {
  try {
    const response = await fetch(`${API_URL}/health`);
    return response.ok;
  } catch (error) {
    console.error("Backend health check failed:", error);
    return false;
  }
};