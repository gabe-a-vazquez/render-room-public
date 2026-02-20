import React, {
  useState,
  useRef,
  useImperativeHandle,
  forwardRef,
  useCallback,
} from "react";
import BeforeAfterSlider from "./BeforeAfterSlider";

interface ImageUploadProps {
  onImageUpload?: (imageUrl: string, imageFile: File) => void;
  onImageUpdate?: (imageUrl: string, imageFile: File) => void;
  isGenerating?: boolean;
  uploadedImage?: string | null;
  uploadedImageFile?: File | null;
  originalImageUrl?: string | null;
  originalImageFile?: File | null;
  isPlacingProduct?: boolean;
  disabled?: boolean;
}

export interface ImageUploadRef {
  updateCurrentImage: (newImageUrl: string) => void;
}

const ImageUpload = forwardRef<ImageUploadRef, ImageUploadProps>(
  (props, ref) => {
    const {
      onImageUpload,
      onImageUpdate,
      isGenerating = false,
      uploadedImage: propUploadedImage,
      uploadedImageFile: propUploadedImageFile,
      originalImageUrl: propOriginalImageUrl,
      originalImageFile: propOriginalImageFile,
      isPlacingProduct = false,
      disabled = false,
    } = props;
    const [localUploadedImage, setLocalUploadedImage] = useState<string | null>(
      null
    );
    const [uploadedImageFile, setUploadedImageFile] = useState<File | null>(
      null
    );
    const [localOriginalImage, setLocalOriginalImage] = useState<string | null>(
      null
    );
    const [localOriginalImageFile, setLocalOriginalImageFile] =
      useState<File | null>(null);
    const [isDragging, setIsDragging] = useState(false);

    // Use props if provided, otherwise use local state
    const uploadedImage =
      propUploadedImage !== undefined ? propUploadedImage : localUploadedImage;
    const currentImageFile = propUploadedImageFile || uploadedImageFile;
    const originalImageUrl = propOriginalImageUrl || localOriginalImage;
    const originalImageFile = propOriginalImageFile || localOriginalImageFile;
    const fileInputRef = useRef<HTMLInputElement>(null);

    useImperativeHandle(ref, () => ({
      updateCurrentImage,
    }));

    const handleDragOver = (e: React.DragEvent) => {
      e.preventDefault();
      setIsDragging(true);
    };

    const handleDragLeave = (e: React.DragEvent) => {
      e.preventDefault();
      setIsDragging(false);
    };

    const handleDrop = (e: React.DragEvent) => {
      e.preventDefault();
      setIsDragging(false);

      const files = e.dataTransfer.files;
      if (files.length > 0) {
        handleFileUpload(files[0]);
      }
    };

    const handleFileUpload = (file: File) => {
      if (file.type.startsWith("image/")) {
        const reader = new FileReader();
        reader.onload = (e) => {
          const result = e.target?.result as string;
          setLocalUploadedImage(result);
          setUploadedImageFile(file);
          // Set original image only on first upload (if not already set)
          if (!localOriginalImage) {
            setLocalOriginalImage(result);
            setLocalOriginalImageFile(file);
          }
          // Notify parent component
          if (onImageUpload) {
            onImageUpload(result, file);
          }
        };
        reader.readAsDataURL(file);
      }
    };

    const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      const files = e.target.files;
      if (files && files.length > 0) {
        handleFileUpload(files[0]);
      }
    };

    const dataURLtoFile = (dataurl: string, filename: string): File => {
      const arr = dataurl.split(",");
      if (arr.length < 2) throw new Error("Invalid data URL");
      const mimeMatch = arr[0].match(/:(.*?);/);
      if (!mimeMatch || !mimeMatch[1])
        throw new Error("Could not parse MIME type from data URL");

      const mime = mimeMatch[1];
      const bstr = atob(arr[1]);
      let n = bstr.length;
      const u8arr = new Uint8Array(n);
      while (n--) {
        u8arr[n] = bstr.charCodeAt(n);
      }
      return new File([u8arr], filename, { type: mime });
    };

    const updateCurrentImage = (newImageUrl: string) => {
      const newImageFile = dataURLtoFile(newImageUrl, "composite-image.jpg");
      setLocalUploadedImage(newImageUrl);
      setUploadedImageFile(newImageFile);
      if (onImageUpdate) {
        onImageUpdate(newImageUrl, newImageFile);
      }
    };

    return (
      <div className="w-full max-w-4xl mx-auto">
        {!uploadedImage ? (
          /* Upload Area */
          <div
            className={`aspect-video border-2 border-dashed rounded-2xl flex items-center justify-center transition-colors ${
              disabled
                ? "border-gray-200 bg-gray-50 cursor-not-allowed"
                : isDragging
                ? "border-blue-400 bg-blue-50"
                : "border-gray-300 hover:border-gray-400"
            }`}
            onDragOver={disabled ? undefined : handleDragOver}
            onDragLeave={disabled ? undefined : handleDragLeave}
            onDrop={disabled ? undefined : handleDrop}
          >
            <div className="space-y-4 text-center">
              {/* Sample Room Image with Before/After Slider - Keep full opacity */}
              <div className="flex justify-center">
                <div className="w-64 h-64 bg-gray-200 rounded-lg overflow-hidden">
                  <BeforeAfterSlider
                    beforeImage="/images/sample-room.png"
                    afterImage="/images/sample-room-after.png"
                    className="w-full h-full"
                  />
                </div>
              </div>
              {/* Only apply opacity to button */}
              <div className="flex justify-center">
                <button
                  onClick={() => !disabled && fileInputRef.current?.click()}
                  disabled={disabled}
                  className={`inline-flex items-center justify-center w-12 h-12 bg-gray-100 hover:bg-gray-200 rounded-full transition-colors ${
                    disabled ? "cursor-not-allowed opacity-50" : ""
                  }`}
                >
                  <svg
                    className="w-6 h-6 text-gray-600"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M12 4v16m8-8H4"
                    />
                  </svg>
                </button>
              </div>
              {/* Keep text at full opacity */}
              <div className="text-sm text-gray-500">
                {disabled ? (
                  <>
                    <a
                      href="/login"
                      className="text-blue-600 hover:text-blue-700 underline font-medium"
                    >
                      Login
                    </a>{" "}
                    to start designing.
                  </>
                ) : (
                  "Click to upload or drag and drop your image here"
                )}
              </div>
            </div>
          </div>
        ) : (
          /* Uploaded Image Display */
          <div className="aspect-video relative">
            <div className="relative w-full flex items-center justify-center overflow-hidden">
              {/* Loading overlay */}
              {isPlacingProduct && (
                <div className="absolute inset-0 bg-gradient-to-br from-gray-200 to-gray-300 overflow-hidden">
                  <div className="relative w-full h-full flex items-center justify-center">
                    {/* Shockwave animation */}
                    <div className="absolute inset-0 overflow-hidden">
                      <div
                        className="absolute inset-y-0 w-32 bg-gradient-to-r from-transparent via-white/60 to-transparent blur-xl"
                        style={{
                          animation: "shockwave 2s ease-in-out infinite",
                        }}
                      />
                    </div>
                  </div>
                </div>
              )}

              <img
                src={uploadedImage}
                alt="Uploaded room"
                className={`w-full object-contain select-none ${
                  isPlacingProduct ? "opacity-0" : "opacity-100"
                }`}
                draggable={false}
              />
            </div>
          </div>
        )}

        {/* Keyframe animation styles */}
        <style>{`
          @keyframes shockwave {
            0% {
              left: -128px;
            }
            100% {
              left: 100%;
            }
          }
        `}</style>

        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          onChange={handleFileInputChange}
          className="hidden"
        />
      </div>
    );
  }
);

ImageUpload.displayName = "ImageUpload";

export default ImageUpload;
