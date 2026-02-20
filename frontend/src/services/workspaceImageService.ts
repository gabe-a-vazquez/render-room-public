import { supabase } from '../lib/supabase';

export interface WorkspaceImage {
  id: string;
  workspace_id: string;
  name: string;
  original_image_url: string;
  current_image_url: string;
  original_file_name: string | null;
  current_file_name: string | null;
  selected_areas: any[];
  position: number;
  created_at: string;
  updated_at: string;
}

export interface CreateWorkspaceImageData {
  workspace_id: string;
  name: string;
  original_image_url: string;
  current_image_url: string;
  original_file_name?: string;
  current_file_name?: string;
  selected_areas?: any[];
}

export interface UpdateWorkspaceImageData {
  name?: string;
  current_image_url?: string;
  current_file_name?: string;
  selected_areas?: any[];
}

export class WorkspaceImageService {
  static async uploadImageToStorage(file: File, folder: string = 'workspace-images'): Promise<string> {
    // Get current user
    const { data: { user } } = await supabase.auth.getUser();

    const fileExt = file.name.split('.').pop();
    const fileName = `${Math.random().toString(36).substring(2)}.${fileExt}`;

    // Include user ID in path for RLS policies
    const filePath = user ? `${user.id}/${fileName}` : `public/${fileName}`;

    const { error: uploadError } = await supabase.storage
      .from('workspace-images')
      .upload(filePath, file);

    if (uploadError) {
      throw new Error(`Failed to upload image: ${uploadError.message}`);
    }

    const { data: { publicUrl } } = supabase.storage
      .from('workspace-images')
      .getPublicUrl(filePath);

    return publicUrl;
  }

  static async addWorkspaceImage(data: CreateWorkspaceImageData): Promise<WorkspaceImage> {
    // Get the next position for this workspace
    const { data: positionData, error: positionError } = await supabase
      .from('workspace_images')
      .select('position')
      .eq('workspace_id', data.workspace_id)
      .order('position', { ascending: false })
      .limit(1);

    if (positionError) {
      throw new Error(`Failed to get next position: ${positionError.message}`);
    }

    const nextPosition = positionData && positionData.length > 0 ? positionData[0].position + 1 : 0;

    const { data: workspaceImage, error } = await supabase
      .from('workspace_images')
      .insert([{
        workspace_id: data.workspace_id,
        name: data.name,
        original_image_url: data.original_image_url,
        current_image_url: data.current_image_url,
        original_file_name: data.original_file_name,
        current_file_name: data.current_file_name,
        selected_areas: data.selected_areas || [],
        position: nextPosition
      }])
      .select()
      .single();

    if (error) {
      throw new Error(`Failed to add workspace image: ${error.message}`);
    }

    return workspaceImage as WorkspaceImage;
  }

  static async getWorkspaceImages(workspaceId: string): Promise<WorkspaceImage[]> {
    const { data: images, error } = await supabase
      .from('workspace_images')
      .select('*')
      .eq('workspace_id', workspaceId)
      .order('position', { ascending: true });

    if (error) {
      throw new Error(`Failed to get workspace images: ${error.message}`);
    }

    return images || [];
  }

  static async updateWorkspaceImage(id: string, data: UpdateWorkspaceImageData): Promise<WorkspaceImage> {
    const { data: workspaceImage, error } = await supabase
      .from('workspace_images')
      .update({ ...data, updated_at: new Date().toISOString() })
      .eq('id', id)
      .select()
      .single();

    if (error) {
      throw new Error(`Failed to update workspace image: ${error.message}`);
    }

    return workspaceImage;
  }

  static async deleteWorkspaceImage(id: string): Promise<void> {
    const { error } = await supabase
      .from('workspace_images')
      .delete()
      .eq('id', id);

    if (error) {
      throw new Error(`Failed to delete workspace image: ${error.message}`);
    }
  }

  static async reorderWorkspaceImages(workspaceId: string, imageIds: string[]): Promise<void> {
    const updates = imageIds.map((id, index) => ({
      id,
      position: index,
      updated_at: new Date().toISOString()
    }));

    const { error } = await supabase
      .from('workspace_images')
      .upsert(updates);

    if (error) {
      throw new Error(`Failed to reorder workspace images: ${error.message}`);
    }
  }
}