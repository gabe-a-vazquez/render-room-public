import { supabase } from '../lib/supabase';

export interface Workspace {
  id: string;
  user_id: string;
  name: string;
  created_at: string;
  updated_at: string;
}

export interface CreateWorkspaceData {
  name: string;
}

export interface UpdateWorkspaceData {
  name?: string;
}

export class WorkspaceService {
  static async createWorkspace(data: CreateWorkspaceData): Promise<Workspace> {
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      throw new Error('Must be authenticated to create workspace');
    }

    const { data: workspace, error } = await supabase
      .from('workspaces')
      .insert([{ name: data.name, user_id: user.id }])
      .select()
      .single();

    if (error) {
      throw new Error(`Failed to create workspace: ${error.message}`);
    }

    return workspace;
  }

  static async updateWorkspace(id: string, data: UpdateWorkspaceData): Promise<Workspace> {
    const { data: workspace, error } = await supabase
      .from('workspaces')
      .update({ ...data, updated_at: new Date().toISOString() })
      .eq('id', id)
      .select()
      .single();

    if (error) {
      throw new Error(`Failed to update workspace: ${error.message}`);
    }

    return workspace;
  }

  static async getWorkspace(id: string): Promise<Workspace | null> {
    const { data: workspace, error } = await supabase
      .from('workspaces')
      .select('*')
      .eq('id', id)
      .single();

    if (error) {
      if (error.code === 'PGRST116') {
        return null; // No rows found
      }
      throw new Error(`Failed to get workspace: ${error.message}`);
    }

    return workspace;
  }

  static async getUserWorkspaces(): Promise<Workspace[]> {
    const { data: workspaces, error } = await supabase
      .from('workspaces')
      .select('*')
      .order('updated_at', { ascending: false });

    if (error) {
      throw new Error(`Failed to get user workspaces: ${error.message}`);
    }

    return workspaces || [];
  }

  static async deleteWorkspace(id: string): Promise<void> {
    const { error } = await supabase
      .from('workspaces')
      .delete()
      .eq('id', id);

    if (error) {
      throw new Error(`Failed to delete workspace: ${error.message}`);
    }
  }
}