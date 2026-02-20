import { useState, useEffect, useCallback } from 'react';
import { WorkspaceImageService, WorkspaceImage, CreateWorkspaceImageData, UpdateWorkspaceImageData } from '../services/workspaceImageService';
import { supabase } from '../lib/supabase';

export interface LocalWorkspaceImage {
  id: string;
  name: string;
  imageUrl: string;
  imageFile: File;
  originalImageUrl: string;
  originalImageFile: File;
  currentStorageUrl?: string; // Storage URL for current image (different from imageUrl which is data URL)
  isUploaded: boolean; // Track if this image is saved to database
}

export interface UseWorkspaceImagesReturn {
  workspaceImages: LocalWorkspaceImage[];
  isLoading: boolean;
  error: string | null;
  addWorkspaceImage: (imageUrl: string, imageFile: File, name?: string, targetWorkspaceId?: string) => Promise<string>;
  updateWorkspaceImage: (imageId: string, imageUrl: string, imageFile: File) => Promise<void>;
  updateImageName: (imageId: string, newName: string) => Promise<void>;
  removeWorkspaceImage: (imageId: string) => Promise<void>;
  copyWorkspaceImage: (sourceImageId: string) => Promise<string>;
  refreshWorkspaceImages: () => Promise<void>;
  clearError: () => void;
  setWorkspaceId: (newWorkspaceId: string) => void;
}

export const useWorkspaceImages = (workspaceId?: string): UseWorkspaceImagesReturn => {
  const [workspaceImages, setWorkspaceImages] = useState<LocalWorkspaceImage[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [currentWorkspaceId, setCurrentWorkspaceId] = useState<string | undefined>(workspaceId);

  // Update current workspace ID when it changes
  useEffect(() => {
    if (workspaceId !== currentWorkspaceId) {
      setCurrentWorkspaceId(workspaceId);
    }
  }, [workspaceId, currentWorkspaceId]);

  // Load workspace images when workspaceId changes
  useEffect(() => {
    if (currentWorkspaceId) {
      loadWorkspaceImages(currentWorkspaceId);
    } else {
      setWorkspaceImages([]);
    }
  }, [currentWorkspaceId]);

  const loadWorkspaceImages = async (wId: string) => {
    try {
      setIsLoading(true);
      setError(null);
      const images = await WorkspaceImageService.getWorkspaceImages(wId);

      // Convert database images to local format
      const localImages: LocalWorkspaceImage[] = await Promise.all(
        images.map(async (dbImage) => {
          try {
            // Try to fetch the image and convert to data URL for reliable display
            const response = await fetch(dbImage.current_image_url);
            if (response.ok) {
              const blob = await response.blob();
              const dataUrl = await new Promise<string>((resolve) => {
                const reader = new FileReader();
                reader.onloadend = () => resolve(reader.result as string);
                reader.readAsDataURL(blob);
              });

              // Create a proper File object from the blob
              const imageFile = new File([blob], dbImage.current_file_name || 'image.jpg', { type: blob.type });

              return {
                id: dbImage.id,
                name: dbImage.name,
                imageUrl: dataUrl, // Use data URL for reliable display
                imageFile,
                originalImageUrl: dbImage.original_image_url,
                originalImageFile: imageFile,
                currentStorageUrl: dbImage.current_image_url,
                isUploaded: true
              };
            } else {
              // Fallback to storage URL if fetch fails
              return {
                id: dbImage.id,
                name: dbImage.name,
                imageUrl: dbImage.current_image_url,
                imageFile: new File([], dbImage.current_file_name || 'image.jpg'),
                originalImageUrl: dbImage.original_image_url,
                originalImageFile: new File([], dbImage.original_file_name || 'image.jpg'),
                currentStorageUrl: dbImage.current_image_url,
                isUploaded: true
              };
            }
          } catch (fetchError) {
            console.error('Failed to fetch image:', dbImage.current_image_url, fetchError);
            // Fallback to storage URL
            return {
              id: dbImage.id,
              name: dbImage.name,
              imageUrl: dbImage.current_image_url,
              imageFile: new File([], dbImage.current_file_name || 'image.jpg'),
              originalImageUrl: dbImage.original_image_url,
              originalImageFile: new File([], dbImage.original_file_name || 'image.jpg'),
              currentStorageUrl: dbImage.current_image_url,
              isUploaded: true
            };
          }
        })
      );

      setWorkspaceImages(localImages);
    } catch (err) {
      console.error('Failed to load workspace images:', err);
      setError(err instanceof Error ? err.message : 'Failed to load workspace images');
    } finally {
      setIsLoading(false);
    }
  };

  const generateId = () => Math.random().toString(36).substr(2, 9);

  const addWorkspaceImage = useCallback(async (imageUrl: string, imageFile: File, name?: string, targetWorkspaceId?: string): Promise<string> => {
    const effectiveWorkspaceId = targetWorkspaceId || currentWorkspaceId;

    if (!effectiveWorkspaceId) {
      // For unauthenticated users or when no workspace exists, just store locally
      const newImageId = generateId();
      const imageName = name || `Design ${workspaceImages.length + 1}`;

      const localImage: LocalWorkspaceImage = {
        id: newImageId,
        name: imageName,
        imageUrl,
        imageFile,
        originalImageUrl: imageUrl,
        originalImageFile: imageFile,
        isUploaded: false
      };

      setWorkspaceImages(prev => [...prev, localImage]);
      return newImageId;
    }

    const newImageId = generateId();
    const imageName = name || `Design ${workspaceImages.length + 1}`;

    // Add to local state immediately for responsive UI
    const localImage: LocalWorkspaceImage = {
      id: newImageId,
      name: imageName,
      imageUrl,
      imageFile,
      originalImageUrl: imageUrl,
      originalImageFile: imageFile,
      isUploaded: false
    };

    setWorkspaceImages(prev => [...prev, localImage]);

    try {
      // Upload to storage and save to database
      const originalImageUrl = await WorkspaceImageService.uploadImageToStorage(imageFile, 'workspace-images');

      const createData: CreateWorkspaceImageData = {
        workspace_id: effectiveWorkspaceId,
        name: imageName,
        original_image_url: originalImageUrl,
        current_image_url: originalImageUrl,
        original_file_name: imageFile.name,
        current_file_name: imageFile.name,
        selected_areas: []
      };

      const dbImage = await WorkspaceImageService.addWorkspaceImage(createData);

      // Update local state with database ID and mark as uploaded
      // Keep the same imageUrl to prevent flicker, only update metadata
      setWorkspaceImages(prev => prev.map(img =>
        img.id === newImageId
          ? {
              ...img,
              id: dbImage.id,
              isUploaded: true,
              originalImageUrl,
              currentStorageUrl: originalImageUrl,
              // Keep the current imageUrl to prevent flicker
              // imageUrl: originalImageUrl  // Commented out to prevent flicker
            }
          : img
      ));

      return dbImage.id;

    } catch (err) {
      console.error('Failed to save workspace image:', err);
      setError(err instanceof Error ? err.message : 'Failed to save workspace image');
      // Remove from local state if save failed
      setWorkspaceImages(prev => prev.filter(img => img.id !== newImageId));
      throw err;
    }
  }, [currentWorkspaceId, workspaceImages.length]);

  const updateWorkspaceImage = useCallback(async (imageId: string, imageUrl: string, imageFile: File) => {
    // Update local state immediately
    setWorkspaceImages(prev => prev.map(img =>
      img.id === imageId
        ? { ...img, imageUrl, imageFile }
        : img
    ));

    const image = workspaceImages.find(img => img.id === imageId);
    if (!image?.isUploaded) return; // Skip database update for unsaved images

    try {
      // Upload new image to storage
      const currentImageUrl = await WorkspaceImageService.uploadImageToStorage(imageFile, 'workspace-images');

      const updateData: UpdateWorkspaceImageData = {
        current_image_url: currentImageUrl,
        current_file_name: imageFile.name,
        selected_areas: []
      };

      await WorkspaceImageService.updateWorkspaceImage(imageId, updateData);

      // Update local state with storage URL
      setWorkspaceImages(prev => prev.map(img =>
        img.id === imageId
          ? { ...img, imageUrl: currentImageUrl, currentStorageUrl: currentImageUrl }
          : img
      ));

    } catch (err) {
      console.error('Failed to update workspace image:', err);
      setError(err instanceof Error ? err.message : 'Failed to update workspace image');
    }
  }, [workspaceImages]);

  const updateImageName = useCallback(async (imageId: string, newName: string) => {
    // Update local state immediately
    setWorkspaceImages(prev => prev.map(img =>
      img.id === imageId ? { ...img, name: newName } : img
    ));

    const image = workspaceImages.find(img => img.id === imageId);
    if (!image?.isUploaded) return; // Skip database update for unsaved images

    try {
      const updateData: UpdateWorkspaceImageData = { name: newName };
      await WorkspaceImageService.updateWorkspaceImage(imageId, updateData);
    } catch (err) {
      console.error('Failed to update image name:', err);
      setError(err instanceof Error ? err.message : 'Failed to update image name');
    }
  }, [workspaceImages]);

  const removeWorkspaceImage = useCallback(async (imageId: string) => {
    const image = workspaceImages.find(img => img.id === imageId);

    // Remove from local state immediately
    setWorkspaceImages(prev => prev.filter(img => img.id !== imageId));

    if (!image?.isUploaded) return; // Skip database delete for unsaved images

    try {
      await WorkspaceImageService.deleteWorkspaceImage(imageId);
    } catch (err) {
      console.error('Failed to delete workspace image:', err);
      setError(err instanceof Error ? err.message : 'Failed to delete workspace image');
      // Re-add to local state if delete failed
      setWorkspaceImages(prev => [...prev, image].sort((a, b) => a.name.localeCompare(b.name)));
    }
  }, [workspaceImages]);

  const copyWorkspaceImage = useCallback(async (sourceImageId: string): Promise<string> => {
    const sourceImage = workspaceImages.find(img => img.id === sourceImageId);
    if (!sourceImage) {
      throw new Error('Source image not found');
    }

    const newImageId = generateId();
    const newName = `${sourceImage.name} Copy`;

    // Add to local state immediately
    const copiedImage: LocalWorkspaceImage = {
      id: newImageId,
      name: newName,
      imageUrl: sourceImage.imageUrl,
      imageFile: sourceImage.imageFile,
      originalImageUrl: sourceImage.originalImageUrl,
      originalImageFile: sourceImage.originalImageFile,
      currentStorageUrl: sourceImage.currentStorageUrl,
      isUploaded: false
    };

    setWorkspaceImages(prev => [...prev, copiedImage]);

    if (!workspaceId) {
      return newImageId; // Return local ID if no workspace
    }

    try {
      if (sourceImage.isUploaded) {
        // Create database entry for copied image
        const createData: CreateWorkspaceImageData = {
          workspace_id: workspaceId,
          name: newName,
          original_image_url: sourceImage.originalImageUrl,
          current_image_url: sourceImage.currentStorageUrl || sourceImage.originalImageUrl,
          original_file_name: sourceImage.originalImageFile.name || 'image.jpg',
          current_file_name: sourceImage.imageFile.name || 'image.jpg',
          selected_areas: []
        };

        const dbImage = await WorkspaceImageService.addWorkspaceImage(createData);

        // Copy associated cart items
        try {
          const { data: cartItems } = await supabase
            .from('cart_items')
            .select('*')
            .eq('workspace_image_id', sourceImageId);

          if (cartItems && cartItems.length > 0) {
            const newCartItems = cartItems.map(item => ({
              user_id: item.user_id,
              workspace_id: item.workspace_id,
              workspace_image_id: dbImage.id, // new image ID
              product_id: item.product_id,
              quantity: item.quantity,
              placement_position: item.placement_position
            }));

            const { error: insertError } = await supabase
              .from('cart_items')
              .insert(newCartItems);

            if (insertError) {
              console.error('Failed to copy cart items:', insertError);
            }
          }
        } catch (cartError) {
          console.error('Error copying cart items:', cartError);
          // Don't fail the entire copy operation if cart copying fails
        }

        // Update local state with database ID
        setWorkspaceImages(prev => prev.map(img =>
          img.id === newImageId
            ? { ...img, id: dbImage.id, isUploaded: true }
            : img
        ));

        return dbImage.id;
      }

      return newImageId;
    } catch (err) {
      console.error('Failed to copy workspace image:', err);
      setError(err instanceof Error ? err.message : 'Failed to copy workspace image');
      // Remove from local state if save failed
      setWorkspaceImages(prev => prev.filter(img => img.id !== newImageId));
      throw err;
    }
  }, [workspaceImages, currentWorkspaceId]);

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  const refreshWorkspaceImages = useCallback(async () => {
    if (currentWorkspaceId) {
      await loadWorkspaceImages(currentWorkspaceId);
    }
  }, [currentWorkspaceId]);

  const setWorkspaceId = useCallback((newWorkspaceId: string) => {
    console.log('Setting workspace ID:', newWorkspaceId);
    setCurrentWorkspaceId(newWorkspaceId);
  }, []);

  return {
    workspaceImages,
    isLoading,
    error,
    addWorkspaceImage,
    updateWorkspaceImage,
    updateImageName,
    removeWorkspaceImage,
    copyWorkspaceImage,
    refreshWorkspaceImages,
    clearError,
    setWorkspaceId
  };
};