import { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from './useAuth';
import { WorkspaceService, Workspace, CreateWorkspaceData, UpdateWorkspaceData } from '../services/workspaceService';

export type SaveStatus = 'saved' | 'saving' | 'error' | 'pending';

export interface UseWorkspaceReturn {
  workspace: Workspace | null;
  saveStatus: SaveStatus;
  createWorkspace: (data: CreateWorkspaceData) => Promise<Workspace>;
  updateWorkspace: (data: UpdateWorkspaceData) => Promise<void>;
  saveError: string | null;
  clearError: () => void;
}

const DEBOUNCE_DELAY = 800; // 800ms debounce

export const useWorkspace = (initialWorkspaceId?: string): UseWorkspaceReturn => {
  const { isAuthenticated, user } = useAuth();
  const navigate = useNavigate();
  const [workspace, setWorkspace] = useState<Workspace | null>(null);
  const [saveStatus, setSaveStatus] = useState<SaveStatus>('saved');
  const [saveError, setSaveError] = useState<string | null>(null);

  const debounceTimerRef = useRef<NodeJS.Timeout | null>(null);
  const pendingUpdatesRef = useRef<UpdateWorkspaceData>({});

  // Load workspace on mount or clear when no workspaceId
  useEffect(() => {
    if (isAuthenticated && initialWorkspaceId) {
      loadWorkspace(initialWorkspaceId);
    } else if (!initialWorkspaceId) {
      // Clear workspace when navigating to root without workspace ID
      setWorkspace(null);
      setSaveStatus('saved');
      setSaveError(null);
    }
  }, [isAuthenticated, initialWorkspaceId]);

  const loadWorkspace = async (workspaceId: string) => {
    try {
      const loadedWorkspace = await WorkspaceService.getWorkspace(workspaceId);
      setWorkspace(loadedWorkspace);
      setSaveStatus('saved');
    } catch (error) {
      console.error('Failed to load workspace:', error);
      setSaveError(error instanceof Error ? error.message : 'Failed to load workspace');
      setSaveStatus('error');
    }
  };

  const createWorkspace = useCallback(async (data: CreateWorkspaceData) => {
    if (!isAuthenticated) {
      throw new Error('Must be authenticated to create workspace');
    }

    try {
      setSaveStatus('saving');
      setSaveError(null);
      const newWorkspace = await WorkspaceService.createWorkspace(data);
      setWorkspace(newWorkspace);
      setSaveStatus('saved');
      return newWorkspace;
    } catch (error) {
      console.error('Failed to create workspace:', error);
      setSaveError(error instanceof Error ? error.message : 'Failed to create workspace');
      setSaveStatus('error');
      throw error;
    }
  }, [isAuthenticated]);

  const debouncedSave = useCallback(async () => {
    if (!workspace?.id || Object.keys(pendingUpdatesRef.current).length === 0) {
      return;
    }

    try {
      setSaveStatus('saving');
      setSaveError(null);

      const updatedWorkspace = await WorkspaceService.updateWorkspace(
        workspace.id,
        pendingUpdatesRef.current
      );

      setWorkspace(updatedWorkspace);
      setSaveStatus('saved');
      pendingUpdatesRef.current = {}; // Clear pending updates
    } catch (error) {
      console.error('Failed to save workspace:', error);
      setSaveError(error instanceof Error ? error.message : 'Failed to save workspace');
      setSaveStatus('error');
    }
  }, [workspace?.id]);

  const updateWorkspace = useCallback(async (data: UpdateWorkspaceData) => {
    if (!isAuthenticated) {
      throw new Error('Must be authenticated to update workspace');
    }

    // If no workspace exists, create one first
    if (!workspace) {
      try {
        const newWorkspace = await createWorkspace({ name: data.name || 'Untitled Workspace' });
        // Navigate to the new workspace URL
        navigate(`/workspace/${newWorkspace.id}`);
        return; // createWorkspace will set the workspace state
      } catch (error) {
        console.error('Failed to create workspace for update:', error);
        throw error;
      }
    }

    // Merge with pending updates
    pendingUpdatesRef.current = { ...pendingUpdatesRef.current, ...data };

    // Update local state immediately for optimistic UI
    setWorkspace(prev => prev ? { ...prev, ...data } : prev);
    setSaveStatus('pending');
    setSaveError(null);

    // Clear existing debounce timer
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }

    // Set new debounce timer
    debounceTimerRef.current = setTimeout(debouncedSave, DEBOUNCE_DELAY);
  }, [isAuthenticated, workspace, debouncedSave, createWorkspace]);

  const clearError = useCallback(() => {
    setSaveError(null);
    if (saveStatus === 'error') {
      setSaveStatus('saved');
    }
  }, [saveStatus]);

  // Cleanup debounce timer on unmount
  useEffect(() => {
    return () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
    };
  }, []);

  return {
    workspace,
    saveStatus,
    createWorkspace,
    updateWorkspace,
    saveError,
    clearError,
  };
};