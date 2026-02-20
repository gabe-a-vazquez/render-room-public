import React, { useState, useRef, useEffect } from "react";
import { useCart } from "../../context/CartContext";
import { useSidebar } from "../../context/SidebarContext";
import { useShoppingPanel } from "../../context/ShoppingPanelContext";
import { useAuth } from "../../hooks/useAuth";
import { processProduct } from "../../services/backendApiService";
import { searchGoogleShopping } from "../../services/serpApiService";

interface BottomInputProps {
  onProductAdd?: (productData: {
    name: string;
    price: number;
    image: string;
    link?: string;
  }) => void;
  isGenerating?: boolean;
  activeImageId?: string;
  workspaceId?: string;
  environmentImageUrl?: string;
  onImageGenerated?: () => Promise<void>;
  onImageGeneratingChange?: (imageId: string, isGenerating: boolean) => void;
}

const BottomInput: React.FC<BottomInputProps> = ({
  onProductAdd,
  isGenerating = false,
  activeImageId,
  workspaceId,
  environmentImageUrl,
  onImageGenerated,
  onImageGeneratingChange,
}) => {
  const { addItem, setProcessing } = useCart();
  const { sidebarWidth, isCollapsed, setActiveTab } = useSidebar();
  const {
    isOpen: isShoppingPanelOpen,
    openPanel,
    setShoppingResults,
    setSearchQuery,
    setIsLoading: setShoppingLoading,
    selectedProduct,
    clearSelectedProduct,
  } = useShoppingPanel();
  const { isAuthenticated, user } = useAuth();
  const [isShoppingMode, setIsShoppingMode] = useState(false);
  const [isDraggingInput, setIsDraggingInput] = useState(false);
  const [attachedImage, setAttachedImage] = useState<string | null>(null);
  const [attachedImageFile, setAttachedImageFile] = useState<File | null>(null);
  const [attachedProductInfo, setAttachedProductInfo] = useState<{
    title: string;
    price: number;
    link: string;
    source: string;
  } | null>(null);
  const [textInput, setTextInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isFocused, setIsFocused] = useState(false);
  const [hasOverflow, setHasOverflow] = useState(false);
  const attachmentInputRef = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  const checkOverflow = () => {
    if (textareaRef.current) {
      const { scrollHeight, clientHeight, scrollTop } = textareaRef.current;
      const hasContentOverflow = scrollHeight > clientHeight;
      const isScrolledDown = scrollTop > 0;
      setHasOverflow(hasContentOverflow && isScrolledDown);
    }
  };

  // Helper function to convert image URL to base64
  const urlToBase64 = async (url: string): Promise<string> => {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.crossOrigin = "Anonymous";
      img.onload = () => {
        const canvas = document.createElement("canvas");
        canvas.width = img.width;
        canvas.height = img.height;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          reject(new Error("Failed to get canvas context"));
          return;
        }
        ctx.drawImage(img, 0, 0);
        const dataURL = canvas.toDataURL("image/png");
        resolve(dataURL);
      };
      img.onerror = () => reject(new Error("Failed to load image"));
      img.src = url;
    });
  };

  useEffect(() => {
    checkOverflow();
  }, [textInput, isFocused]);

  // Handle product selection from shopping panel
  useEffect(() => {
    if (selectedProduct) {
      // Use backend proxy to convert image to base64 (avoids CORS issues)
      const fetchImageAsBase64 = async () => {
        try {
          const backendUrl = import.meta.env.API_URL || "http://localhost:8000";
          const response = await fetch(
            `${backendUrl}/api/shopping/image-to-base64?url=${encodeURIComponent(
              selectedProduct.image
            )}`
          );

          if (!response.ok) {
            throw new Error("Failed to convert image");
          }

          const data = await response.json();

          if (data.success && data.data_url) {
            setAttachedImage(data.data_url);
            // Store product metadata
            setAttachedProductInfo({
              title: selectedProduct.title,
              price: selectedProduct.price,
              link: selectedProduct.link,
              source: selectedProduct.source,
            });
            setIsShoppingMode(false); // Switch to placement mode
            // Focus the textarea
            setTimeout(() => textareaRef.current?.focus(), 100);
          }
        } catch (error) {
          console.error("Error converting product image:", error);
          // Fallback: just set the URL directly (may not work due to CORS)
          setAttachedImage(selectedProduct.image);
          setAttachedProductInfo({
            title: selectedProduct.title,
            price: selectedProduct.price,
            link: selectedProduct.link,
            source: selectedProduct.source,
          });
          setIsShoppingMode(false);
          setTimeout(() => textareaRef.current?.focus(), 100);
        }
      };

      fetchImageAsBase64();

      // Clear the selection after handling
      clearSelectedProduct();
    }
  }, [selectedProduct, clearSelectedProduct]);

  const handleAttachmentUpload = (file: File) => {
    if (file.type.startsWith("image/")) {
      const reader = new FileReader();
      reader.onload = (e) => {
        const result = e.target?.result as string;
        setAttachedImage(result);
        setAttachedImageFile(file);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleAttachmentInputChange = (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      handleAttachmentUpload(files[0]);
      // Reset the input value to allow selecting the same file again
      e.target.value = "";
    }
  };

  const handleInputDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDraggingInput(true);
  };

  const handleInputDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDraggingInput(false);
  };

  const handleInputDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDraggingInput(false);

    const files = e.dataTransfer.files;
    if (files.length > 0) {
      handleAttachmentUpload(files[0]);
    }
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLTextAreaElement>) => {
    const items = e.clipboardData.items;
    for (let i = 0; i < items.length; i++) {
      if (items[i].type.startsWith("image/")) {
        e.preventDefault();
        const file = items[i].getAsFile();
        if (file) {
          handleAttachmentUpload(file);
        }
        break;
      }
    }
  };

  const handleCancelRequest = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
      setIsLoading(false);
      setProcessing(undefined);
      if (onImageGeneratingChange && activeImageId) {
        onImageGeneratingChange(activeImageId, false);
      }
    }
  };

  const handleAddToCart = async () => {
    // SHOPPING MODE: Search with SerpApi
    if (isShoppingMode) {
      if (!textInput.trim()) {
        alert("Please describe what you're looking for");
        return;
      }

      const query = textInput.trim();
      setTextInput(""); // Clear input immediately
      setIsLoading(true);
      setShoppingLoading(true);

      // Immediately open panel and show loading state
      setSearchQuery(query);
      openPanel();

      try {
        // Call SerpApi with the user's query directly
        const result = await searchGoogleShopping(query, {
          maxResults: 20,
        });

        if (result.success && result.products.length > 0) {
          // Update context with results
          setSearchQuery(result.searchQuery);
          setShoppingResults(result.products);
          console.log(
            `Found ${result.products.length} products for "${query}"`
          );
        } else {
          alert(result.error || "No products found. Try different keywords.");
        }
      } catch (error) {
        console.error("Error searching products:", error);
        alert("Failed to search products. Please try again.");
      } finally {
        setIsLoading(false);
        setShoppingLoading(false);
      }
      return;
    }

    // PLACEMENT MODE: Existing workflow
    if (!attachedImage || !textInput.trim()) {
      alert("Please add an image and description to add to cart");
      return;
    }

    if (!workspaceId || !activeImageId) {
      alert("Please select a workspace and image first");
      return;
    }

    if (!environmentImageUrl) {
      alert("Environment image not found");
      return;
    }

    // Store values before clearing
    const imageToProcess = attachedImage;
    const textToProcess = textInput.trim();
    const productMetadata = attachedProductInfo;

    // Clear input immediately
    setAttachedImage(null);
    setAttachedImageFile(null);
    setAttachedProductInfo(null);
    setTextInput("");

    // Switch to cart tab when submitting a placement request
    setActiveTab("cart");

    setIsLoading(true);
    if (onImageGeneratingChange && activeImageId) {
      onImageGeneratingChange(activeImageId, true);
    }
    setProcessing(activeImageId);

    // Create new AbortController for this request
    abortControllerRef.current = new AbortController();

    try {
      // Convert environment image URL to base64
      const environmentImageBase64 = await urlToBase64(environmentImageUrl);

      // Ensure user is authenticated
      if (!user?.id) {
        alert("You must be logged in to add products");
        return;
      }

      // Call backend API to process product and generate image in parallel
      const response = await processProduct(
        {
          product_image: imageToProcess,
          product_description: textToProcess,
          environment_image: environmentImageBase64,
          user_prompt: textToProcess, // Use the text input as user prompt for generation
          user_id: user.id,
          workspace_id: workspaceId,
          workspace_image_id: activeImageId,
          // Include product metadata if available from shopping results
          ...(productMetadata && {
            product_name: productMetadata.title,
            product_price: productMetadata.price,
            product_url: productMetadata.link,
            product_source: productMetadata.source,
          }),
        },
        abortControllerRef.current?.signal
      );

      if (response.success) {
        // Handle successful response
        if (response.product) {
          const productData = {
            name: response.product.name,
            price: response.product.price,
            image: imageToProcess,
            ...(response.product.url && { link: response.product.url }),
          };

          const cartItem = {
            id: response.cart_item_id || `product-${Date.now()}`,
            ...productData,
            imageId: activeImageId,
          };

          // Add to cart context (frontend state)
          // Backend already saved to database
          addItem(cartItem);

          console.log(
            `Product "${
              response.product.name
            }" added to cart for $${response.product.price.toFixed(2)}!`
          );
        }

        // Handle generated image from backend
        if (response.generated_image?.final_image_url) {
          console.log(
            "Backend generated image:",
            response.generated_image.final_image_url
          );
          // The backend already updated the workspace_image, trigger UI refresh
          if (onImageGenerated) {
            console.log("Calling onImageGenerated to refresh workspace images");
            await onImageGenerated();
            console.log("Workspace images refreshed");
          }
        } else {
          console.log("No generated image in response");
        }

        if (response.errors.length > 0) {
          console.warn("Some operations failed:", response.errors);
        }
      } else {
        throw new Error(
          "Backend processing failed: " + response.errors.join(", ")
        );
      }
    } catch (error) {
      // Check if the error was due to abort
      if (error instanceof Error && error.name === "AbortError") {
        console.log("Request cancelled by user");
      } else {
        console.error("Error processing product:", error);
        alert("Failed to process product. Please try again.");
      }
    } finally {
      setIsLoading(false);
      setProcessing(undefined);
      if (onImageGeneratingChange && activeImageId) {
        onImageGeneratingChange(activeImageId, false);
      }
      abortControllerRef.current = null;
    }
  };

  const clearAttachment = () => {
    setAttachedImage(null);
    setAttachedImageFile(null);
    setAttachedProductInfo(null);
  };

  return (
    <div
      className="fixed bottom-8 p-4 transition-all duration-300"
      style={{
        left: isCollapsed ? "60px" : `${sidebarWidth}px`,
        right: isShoppingPanelOpen ? "384px" : 0,
      }}
    >
      <div className="max-w-xl mx-auto">
        <div
          className={`bg-white rounded-2xl border p-4 transition-all ${
            !isAuthenticated
              ? "border-gray-200 opacity-50 pointer-events-none"
              : isDraggingInput
              ? "border-blue-400 bg-blue-50 shadow-lg"
              : isFocused
              ? "border-gray-200 shadow-[0_8px_30px_-5px_rgba(59,130,246,0.4)]"
              : "border-gray-200 shadow-lg"
          }`}
          onDragOver={isAuthenticated ? handleInputDragOver : undefined}
          onDragLeave={isAuthenticated ? handleInputDragLeave : undefined}
          onDrop={isAuthenticated ? handleInputDrop : undefined}
        >
          {attachedImage && !isShoppingMode && (
            <div className="mb-3 flex items-center space-x-3 p-3 bg-gradient-to-r from-blue-50 to-indigo-50 rounded-lg border border-blue-200 shadow-sm">
              <img
                src={attachedImage}
                alt="Attached product"
                className="w-16 h-16 object-cover rounded-md border border-blue-300 shadow-sm"
              />
              <div className="flex-1 min-w-0">
                <span className="text-sm font-medium text-gray-800 block truncate">
                  Product added
                </span>
                <span className="text-xs text-gray-600">
                  Ready to place in your design
                </span>
              </div>
              <button
                onClick={clearAttachment}
                className="text-gray-400 hover:text-red-500 transition-colors p-1 hover:bg-white rounded-full"
                title="Remove product"
              >
                <svg
                  className="w-5 h-5"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M6 18L18 6M6 6l12 12"
                  />
                </svg>
              </button>
            </div>
          )}
          <div className="space-y-3">
            <div className="relative">
              {hasOverflow && (
                <div className="absolute top-0 left-0 right-0 h-3 bg-gradient-to-b from-gray-300/70 to-transparent pointer-events-none z-10 rounded-t-lg" />
              )}
              <textarea
                ref={textareaRef}
                value={textInput}
                onChange={(e) => {
                  setTextInput(e.target.value);
                  setTimeout(checkOverflow, 0);
                }}
                onPaste={handlePaste}
                onFocus={() => setIsFocused(true)}
                onBlur={() => setIsFocused(false)}
                onScroll={checkOverflow}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    handleAddToCart();
                  }
                }}
                placeholder={
                  isDraggingInput
                    ? "Drop image here..."
                    : isShoppingMode
                    ? "What are you looking for? (e.g., modern coffee table)"
                    : "Add an image and describe how you'd like to place it (e.g., 'Place the chair on the left side of the table'). Include a product link if available."
                }
                className="w-full border-none outline-none text-gray-700 placeholder-gray-400 resize-none transition-all duration-200 [&::-webkit-scrollbar]:hidden"
                style={{
                  scrollbarWidth: "none",
                  msOverflowStyle: "none",
                }}
                disabled={isGenerating || isLoading}
                rows={isFocused ? 4 : 1}
              />
            </div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <button
                  onClick={() => attachmentInputRef.current?.click()}
                  disabled={isShoppingMode}
                  className={`flex items-center justify-center w-10 h-10 rounded-full transition-colors ${
                    isShoppingMode
                      ? "opacity-30 cursor-not-allowed"
                      : "hover:bg-gray-100"
                  }`}
                >
                  <svg
                    className="w-6 h-6 text-gray-600"
                    fill="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path d="M5 3c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2H5zm0 2h14v10.5l-3.5-3.5c-.78-.78-2.05-.78-2.83 0L9 15.67l-2.17-2.17c-.78-.78-2.05-.78-2.83 0L5 12.5V5zm4.5 5c.83 0 1.5-.67 1.5-1.5S10.33 7 9.5 7 8 7.67 8 8.5 8.67 10 9.5 10z" />
                    <circle
                      cx="18"
                      cy="6"
                      r="3"
                      fill="white"
                      stroke="currentColor"
                      strokeWidth="1"
                    />
                    <path
                      d="M16.5 6h3M18 4.5v3"
                      stroke="currentColor"
                      strokeWidth="1.5"
                      fill="none"
                    />
                  </svg>
                </button>

                {/* Shopping Mode Toggle Switch */}
                <button
                  onClick={() => setIsShoppingMode(!isShoppingMode)}
                  className="flex items-center gap-2 group"
                  title={
                    isShoppingMode
                      ? "Switch to placement mode"
                      : "Switch to shopping mode"
                  }
                >
                  <svg
                    className="w-5 h-5 text-gray-500 group-hover:text-gray-700 transition-colors"
                    fill="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path d="M7 18c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2zM1 2v2h2l3.6 7.59-1.35 2.45c-.16.28-.25.61-.25.96 0 1.1.9 2 2 2h12v-2H7.42c-.14 0-.25-.11-.25-.25l.03-.12L8.1 13h7.45c.75 0 1.41-.41 1.75-1.03L21.7 4H5.21l-.94-2H1zm16 16c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2z" />
                  </svg>
                  <div
                    className={`relative w-7 h-4 rounded-full transition-colors ${
                      isShoppingMode ? "bg-blue-500" : "bg-gray-300"
                    }`}
                  >
                    <div
                      className={`absolute top-0.5 left-0.5 w-3 h-3 bg-white rounded-full transition-transform ${
                        isShoppingMode ? "translate-x-3" : "translate-x-0"
                      }`}
                    />
                  </div>
                </button>
              </div>
              {isLoading ? (
                <button
                  onClick={handleCancelRequest}
                  className="flex items-center justify-center w-10 h-10 hover:bg-gray-100 rounded-full transition-colors"
                  title="Cancel request"
                >
                  <svg
                    className="w-5 h-5 text-gray-600"
                    fill="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <rect x="6" y="6" width="12" height="12" rx="1" />
                  </svg>
                </button>
              ) : (
                <button
                  onClick={handleAddToCart}
                  disabled={
                    isGenerating ||
                    (!isShoppingMode &&
                      (!attachedImage || !textInput.trim())) ||
                    (isShoppingMode && !textInput.trim())
                  }
                  className={`flex items-center justify-center w-10 h-10 rounded-full transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${
                    !isGenerating &&
                    ((isShoppingMode && textInput.trim()) ||
                      (!isShoppingMode && attachedImage && textInput.trim()))
                      ? "bg-gray-500 hover:bg-gray-600"
                      : "hover:bg-gray-100"
                  }`}
                  title={isShoppingMode ? "Search products" : "Add to cart"}
                >
                  {isShoppingMode ? (
                    <svg
                      className={`w-5 h-5 ${
                        !isGenerating && textInput.trim()
                          ? "text-white"
                          : "text-gray-600"
                      }`}
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                      />
                    </svg>
                  ) : (
                    <svg
                      className={`w-5 h-5 ${
                        !isGenerating && attachedImage && textInput.trim()
                          ? "text-white"
                          : "text-gray-600"
                      }`}
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M12 19V5m-7 7l7-7 7 7"
                      />
                    </svg>
                  )}
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      <input
        ref={attachmentInputRef}
        type="file"
        accept="image/*"
        onChange={handleAttachmentInputChange}
        className="hidden"
      />
    </div>
  );
};

export default BottomInput;
