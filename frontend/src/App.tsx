import { useState, useCallback, memo, useEffect, useRef } from "react";
import {
  BrowserRouter as Router,
  Routes,
  Route,
  useNavigate,
  useParams,
} from "react-router-dom";
import { CartProvider, useCart } from "./context/CartContext";
import { SidebarProvider } from "./context/SidebarContext";
import { ShoppingPanelProvider } from "./context/ShoppingPanelContext";
import Sidebar from "./components/Sidebar/Sidebar";
import ImageUpload, {
  ImageUploadRef,
} from "./components/ImageUpload/ImageUpload";
import BottomInput from "./components/BottomInput/BottomInput";
import EditableDesignName from "./components/EditableDesignName/EditableDesignName";
import WorkspaceDropdown from "./components/WorkspaceDropdown/WorkspaceDropdown";
import ConfirmDialog from "./components/ConfirmDialog/ConfirmDialog";
import { LoginSignup } from "./pages/LoginSignup";
import { AuthCallback } from "./pages/AuthCallback";
import { Dashboard } from "./pages/Dashboard";
import { useAuth } from "./hooks/useAuth";
import { useWorkspace } from "./hooks/useWorkspace";
import {
  useWorkspaceImages,
  LocalWorkspaceImage,
} from "./hooks/useWorkspaceImages";
import { UserMenu } from "./components/UserMenu";
import { checkEnvironment } from "./utils/envCheck";

interface WorkspaceImageProps {
  image: LocalWorkspaceImage;
  onImageUpdate: (imageId: string, imageUrl: string, imageFile: File) => void;
  onNameUpdate: (imageId: string, newName: string) => void;
  onAddDesign: (sourceImageUrl: string, sourceImageFile: File) => void;
  onCopyDesign: (imageId: string) => void;
  onRemoveDesign: (imageId: string) => void;
  onImageSelect: (imageId: string) => void;
  onUploadNewImage: (imageUrl: string, imageFile: File) => void;
  isActive: boolean;
  isGenerating: boolean;
  isPlacingProduct: boolean;
  isLast: boolean;
  imageUploadRef?: React.RefObject<ImageUploadRef>;
}

const WorkspaceImageComponent: React.FC<WorkspaceImageProps> = memo(
  ({
    image,
    onImageUpdate,
    onNameUpdate,
    onAddDesign,
    onCopyDesign,
    onRemoveDesign,
    onImageSelect,
    onUploadNewImage,
    isActive,
    isGenerating,
    isPlacingProduct,
    isLast,
    imageUploadRef,
  }) => {
    const [isDragging, setIsDragging] = useState(false);
    const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
    const addDesignFileInputRef = useRef<HTMLInputElement>(null);

    const handleImageUpdateForThis = useCallback(
      (imageUrl: string, imageFile: File) => {
        onImageUpdate(image.id, imageUrl, imageFile);
      },
      [image.id, onImageUpdate]
    );

    const handleRemoveDesign = useCallback(() => {
      setShowDeleteConfirm(true);
    }, []);

    const confirmDelete = useCallback(() => {
      onRemoveDesign(image.id);
      setShowDeleteConfirm(false);
    }, [image.id, onRemoveDesign]);

    const cancelDelete = useCallback(() => {
      setShowDeleteConfirm(false);
    }, []);

    const handleCopyDesign = useCallback(() => {
      onCopyDesign(image.id);
    }, [image.id, onCopyDesign]);

    const handleImageClick = useCallback(() => {
      onImageSelect(image.id);
    }, [image.id, onImageSelect]);

    const handleNameUpdate = useCallback(
      (newName: string) => {
        onNameUpdate(image.id, newName);
      },
      [image.id, onNameUpdate]
    );

    const handleDragOver = useCallback((e: React.DragEvent) => {
      e.preventDefault();
      setIsDragging(true);
    }, []);

    const handleDragLeave = useCallback((e: React.DragEvent) => {
      e.preventDefault();
      setIsDragging(false);
    }, []);

    const handleDrop = useCallback((e: React.DragEvent) => {
      e.preventDefault();
      setIsDragging(false);

      const files = e.dataTransfer.files;
      if (files.length > 0 && files[0].type.startsWith("image/")) {
        const file = files[0];
        const reader = new FileReader();
        reader.onload = (event) => {
          const result = event.target?.result as string;
          onUploadNewImage(result, file);
        };
        reader.readAsDataURL(file);
      }
    }, [onUploadNewImage]);

    const handleFileInputChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
      const files = e.target.files;
      if (files && files.length > 0 && files[0].type.startsWith("image/")) {
        const file = files[0];
        const reader = new FileReader();
        reader.onload = (event) => {
          const result = event.target?.result as string;
          onUploadNewImage(result, file);
        };
        reader.readAsDataURL(file);
      }
    }, [onUploadNewImage]);

    return (
      <>
        <ConfirmDialog
          isOpen={showDeleteConfirm}
          title="Delete Design"
          message={`Are you sure you want to delete "${image.name}"? This action cannot be undone.`}
          confirmText="Delete"
          cancelText="Cancel"
          onConfirm={confirmDelete}
          onCancel={cancelDelete}
        />
        <div
          className={`relative transition-all duration-300 cursor-pointer`}
          onClick={handleImageClick}
        >
          {/* Control Panel - Top */}
          <div
            className="flex justify-between items-center bg-gray-50 p-2"
            onClick={(e) => e.stopPropagation()}
          >
            <EditableDesignName
              name={image.name}
              onNameChange={handleNameUpdate}
            />
            <div className="flex gap-2">
              {/* Copy Icon */}
              <button
                onClick={handleCopyDesign}
                className="text-gray-500 hover:text-gray-700 transition-colors p-2 hover:bg-gray-100 rounded-lg"
                title="Duplicate design"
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
                    d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z"
                  />
                </svg>
              </button>
              {/* Trash Icon */}
              <button
                onClick={handleRemoveDesign}
                className="text-gray-500 hover:text-gray-700 transition-colors p-2 hover:bg-gray-100 rounded-lg"
                title="Remove design"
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
                    d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                  />
                </svg>
              </button>
            </div>
          </div>

          {/* Main Content Area */}
          <div
            className={
              isActive
                ? "border-[3px] border-gray-50 ring-[3px] ring-blue-500"
                : ""
            }
            style={{
              boxShadow: !isActive ? "0 0 12px rgba(0, 0, 0, 0.25)" : undefined,
            }}
          >
            <ImageUpload
              ref={isActive ? imageUploadRef : undefined}
              onImageUpload={() => {}} // Not used in workspace items
              onImageUpdate={handleImageUpdateForThis}
              isGenerating={isGenerating}
              uploadedImage={image.imageUrl}
              uploadedImageFile={image.imageFile}
              originalImageUrl={image.originalImageUrl}
              originalImageFile={image.originalImageFile}
              isPlacingProduct={isPlacingProduct}
            />
          </div>
        </div>

        {/* Add Design Button - Only show for the last image */}
        {isLast && (
          <div className="flex justify-center mt-4">
            <div
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              onClick={(e) => {
                e.stopPropagation();
                addDesignFileInputRef.current?.click();
              }}
              className={`inline-flex items-center px-4 py-2 text-gray-700 text-sm font-normal rounded-lg border transition-all duration-200 cursor-pointer ${
                isDragging
                  ? "bg-blue-50 border-blue-400 border-2"
                  : "bg-gray-100 hover:bg-gray-200 border-gray-300"
              }`}
            >
              <svg
                className="w-4 h-4 mr-2"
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
              {isDragging ? "Drop image here" : "Add Design"}
            </div>
            <input
              ref={addDesignFileInputRef}
              type="file"
              accept="image/*"
              onChange={handleFileInputChange}
              className="hidden"
            />
          </div>
        )}
      </>
    );
  }
);

function AppContent() {
  const { workspaceId } = useParams<{ workspaceId?: string }>();
  const [activeImageId, setActiveImageId] = useState<string | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [generatingImageIds, setGeneratingImageIds] = useState<Set<string>>(new Set());
  const { setActiveImage, clearActiveImage, loadCartItems } = useCart();
  const { isAuthenticated } = useAuth();
  const { workspace, saveStatus, createWorkspace, updateWorkspace, saveError } =
    useWorkspace(workspaceId);
  const {
    workspaceImages,
    addWorkspaceImage,
    updateWorkspaceImage,
    updateImageName,
    removeWorkspaceImage,
    copyWorkspaceImage,
    refreshWorkspaceImages,
    setWorkspaceId,
  } = useWorkspaceImages(workspaceId);
  const navigate = useNavigate();
  const activeImageUploadRef = useRef<ImageUploadRef>(null);

  // Check which environment file is being used (development only)
  useEffect(() => {
    if (import.meta.env.DEV) {
      checkEnvironment();
    }
  }, []);

  useEffect(() => {
    if (activeImageId) {
      const activeImage = workspaceImages.find(
        (img) => img.id === activeImageId
      );
      if (activeImage) {
        setActiveImage(activeImageId, activeImage.name);
      }
    } else {
      clearActiveImage();
    }
  }, [activeImageId, workspaceImages, setActiveImage, clearActiveImage]);

  // Auto-select the first image when images are loaded
  useEffect(() => {
    if (workspaceImages.length > 0 && !activeImageId) {
      setActiveImageId(workspaceImages[0].id);
    }
  }, [workspaceImages, activeImageId]);

  // Load cart items when workspace changes
  useEffect(() => {
    if (workspace?.id && isAuthenticated) {
      loadCartItems(workspace.id);
    }
  }, [workspace?.id, isAuthenticated, loadCartItems]);

  const handleImageUpload = async (imageUrl: string, imageFile: File) => {
    let currentWorkspace = workspace;

    // Create workspace if needed
    if (isAuthenticated && !currentWorkspace) {
      try {
        currentWorkspace = await createWorkspace({
          name: "Untitled Workspace",
        });
        // Update the workspace images hook with the new workspace ID
        setWorkspaceId(currentWorkspace.id);
        // Navigation will be handled by the useWorkspace hook
      } catch (error) {
        console.error("Failed to create workspace:", error);
        return; // Don't proceed with image upload if workspace creation failed
      }
    }

    // Add image to workspace (or local state if not authenticated)
    try {
      const imageName = `Design ${workspaceImages.length + 1}`;
      const newImageId = await addWorkspaceImage(
        imageUrl,
        imageFile,
        imageName,
        currentWorkspace?.id
      );

      // Set the newly added image as active
      setActiveImageId(newImageId);
    } catch (error) {
      console.error("Failed to add workspace image:", error);
    }
  };

  const handleImageUpdate = useCallback(
    async (imageId: string, imageUrl: string, imageFile: File) => {
      try {
        await updateWorkspaceImage(imageId, imageUrl, imageFile);
      } catch (error) {
        console.error("Failed to update workspace image:", error);
      }
    },
    [updateWorkspaceImage]
  );

  const handleAddDesign = useCallback(
    async (sourceImageUrl: string, sourceImageFile: File) => {
      console.log("handleAddDesign called with:", {
        sourceImageUrl,
        sourceImageFile,
      });
      try {
        const imageName = `Design ${workspaceImages.length + 1}`;
        const newImageId = await addWorkspaceImage(sourceImageUrl, sourceImageFile, imageName);
        // Set the newly added image as active
        setActiveImageId(newImageId);
      } catch (error) {
        console.error("Failed to add design:", error);
      }
    },
    [addWorkspaceImage, workspaceImages.length]
  );

  const handleCopyDesign = useCallback(
    async (sourceImageId: string) => {
      console.log("handleCopyDesign called with:", { sourceImageId });
      try {
        const newImageId = await copyWorkspaceImage(sourceImageId);

        // Refresh cart items BEFORE setting active image to avoid race condition
        if (workspace?.id) {
          await loadCartItems(workspace.id);
        }

        // Set active image after cart items are loaded
        setActiveImageId(newImageId);
      } catch (error) {
        console.error("Failed to copy design:", error);
      }
    },
    [copyWorkspaceImage, workspace?.id, loadCartItems]
  );

  const handleNameUpdate = useCallback(
    async (imageId: string, newName: string) => {
      try {
        await updateImageName(imageId, newName);
      } catch (error) {
        console.error("Failed to update image name:", error);
      }
    },
    [updateImageName]
  );

  const handleRemoveDesign = useCallback(
    async (imageId: string) => {
      try {
        await removeWorkspaceImage(imageId);
        // If we're removing the active image, clear the active state
        setActiveImageId((prev) => (prev === imageId ? null : prev));
      } catch (error) {
        console.error("Failed to remove design:", error);
      }
    },
    [removeWorkspaceImage]
  );

  const handleImageSelect = useCallback((imageId: string) => {
    setActiveImageId(imageId);
  }, []);

  const setImageGenerating = useCallback((imageId: string, isGenerating: boolean) => {
    setGeneratingImageIds(prev => {
      const newSet = new Set(prev);
      if (isGenerating) {
        newSet.add(imageId);
      } else {
        newSet.delete(imageId);
      }
      return newSet;
    });
  }, []);

  const handleNewWorkspace = useCallback(async () => {
    try {
      const newWorkspace = await createWorkspace({
        name: "Untitled Workspace",
      });
      navigate(`/workspace/${newWorkspace.id}`);
    } catch (error) {
      console.error("Failed to create new workspace:", error);
      throw error; // Re-throw so the dropdown can handle the error
    }
  }, [createWorkspace, navigate]);

  return (
    <ShoppingPanelProvider>
      <SidebarProvider>
        <div className="min-h-screen bg-gray-50 flex">
          <div className="sticky top-0 h-screen">
            <Sidebar />
          </div>
          <div className="flex-1 flex flex-col">
          {/* Sticky Header */}
          <div className="sticky top-0 z-10 bg-gray-50 px-6 py-4">
            <div className="flex justify-between items-center">
              <div>
                {isAuthenticated && (
                  <WorkspaceDropdown
                    name={workspace?.name || "Untitled Workspace"}
                    onNameChange={(newName) =>
                      updateWorkspace({ name: newName })
                    }
                    onNewWorkspace={handleNewWorkspace}
                    saveStatus={saveStatus}
                    saveError={saveError}
                  />
                )}
              </div>
              <div className="flex items-center space-x-4">
                {isAuthenticated ? (
                  <UserMenu />
                ) : (
                  <>
                    <button
                      onClick={() => navigate("/login")}
                      className="text-gray-600 hover:text-gray-800 font-medium"
                    >
                      Login
                    </button>
                    <button
                      onClick={() => navigate("/login")}
                      className="bg-black text-white px-6 py-2 rounded-full hover:bg-gray-800 transition-colors"
                    >
                      Sign up
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>
          <main className="flex-1 p-6 overflow-y-auto pb-48">
            <div className="max-w-4xl mx-auto space-y-8">
              {workspaceImages.length === 0 ? (
                /* Initial Upload Area */
                <ImageUpload
                  onImageUpload={handleImageUpload}
                  onImageUpdate={() => {}}
                  isGenerating={isGenerating}
                  uploadedImage={undefined}
                  disabled={!isAuthenticated}
                />
              ) : (
                /* Workspace with stacked images */
                workspaceImages.map((image, index) => (
                  <WorkspaceImageComponent
                    key={image.id}
                    image={image}
                    onImageUpdate={handleImageUpdate}
                    onNameUpdate={handleNameUpdate}
                    onAddDesign={handleAddDesign}
                    onCopyDesign={handleCopyDesign}
                    onRemoveDesign={handleRemoveDesign}
                    onImageSelect={handleImageSelect}
                    onUploadNewImage={handleImageUpload}
                    isActive={activeImageId === image.id}
                    isGenerating={isGenerating}
                    isPlacingProduct={generatingImageIds.has(image.id)}
                    isLast={index === workspaceImages.length - 1}
                    imageUploadRef={
                      activeImageId === image.id
                        ? activeImageUploadRef
                        : undefined
                    }
                  />
                ))
              )}
            </div>
          </main>
        </div>
        <BottomInput
          isGenerating={isGenerating}
          activeImageId={activeImageId ?? undefined}
          workspaceId={workspace?.id}
          environmentImageUrl={
            activeImageId
              ? workspaceImages.find((img) => img.id === activeImageId)
                  ?.imageUrl
              : undefined
          }
          onImageGenerated={refreshWorkspaceImages}
          onImageGeneratingChange={setImageGenerating}
        />
      </div>
      </SidebarProvider>
    </ShoppingPanelProvider>
  );
}

function HomePage() {
  const { isAuthenticated } = useAuth();

  // If authenticated, show dashboard, otherwise show app content
  return isAuthenticated ? <Dashboard /> : <AppContent />;
}

function ProtectedWorkspace() {
  const { isAuthenticated, loading } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!loading && !isAuthenticated) {
      navigate('/login');
    }
  }, [isAuthenticated, loading, navigate]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-gray-600">Loading...</div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return null;
  }

  return <AppContent />;
}

function App() {
  return (
    <Router>
      <CartProvider>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/workspace/:workspaceId" element={<ProtectedWorkspace />} />
          <Route path="/login" element={<LoginSignup />} />
          <Route path="/auth/callback" element={<AuthCallback />} />
        </Routes>
      </CartProvider>
    </Router>
  );
}

export default App;
