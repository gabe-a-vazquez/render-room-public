export interface ShoppingProduct {
  title: string;
  price: number;
  currency: string;
  image: string;
  link: string;
  source: string;
  rating?: number;
  reviews?: number;
  delivery?: string;
}

export interface SerpApiResponse {
  success: boolean;
  products: ShoppingProduct[];
  searchQuery: string;
  error?: string;
}

export async function searchGoogleShopping(
  searchQuery: string,
  options?: {
    maxResults?: number;
    location?: string;
  }
): Promise<SerpApiResponse> {
  const backendUrl = import.meta.env.API_URL || "http://localhost:8000";

  try {
    const params = new URLSearchParams({
      q: searchQuery,
      num: String(options?.maxResults || 20),
      location: options?.location || "United States",
    });

    const response = await fetch(
      `${backendUrl}/api/shopping/search?${params.toString()}`
    );

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.detail || `Request failed: ${response.statusText}`);
    }

    const data = await response.json();

    // Backend already returns formatted data
    const products: ShoppingProduct[] = data.products || [];

    console.log(`Found ${products.length} products for "${searchQuery}"`);

    return {
      success: data.success,
      products,
      searchQuery: data.searchQuery || searchQuery,
    };
  } catch (error) {
    console.error("Shopping search error:", error);
    return {
      success: false,
      products: [],
      searchQuery,
      error: error instanceof Error ? error.message : "Unknown error occurred",
    };
  }
}
