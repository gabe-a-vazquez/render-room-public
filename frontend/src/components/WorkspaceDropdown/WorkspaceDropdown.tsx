import { useState, useRef, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { WorkspaceService, Workspace } from '../../services/workspaceService';
import ConfirmationModal from '../ConfirmationModal/ConfirmationModal';

export type SaveStatus = 'saved' | 'saving' | 'error' | 'pending';

interface WorkspaceDropdownProps {
  name: string;
  onNameChange: (newName: string) => void;
  onNewWorkspace?: () => Promise<void>;
  saveStatus?: SaveStatus;
  saveError?: string | null;
}

const WorkspaceDropdown: React.FC<WorkspaceDropdownProps> = ({
  name,
  onNameChange,
  onNewWorkspace,
  saveStatus = 'saved',
  saveError
}) => {
  const [isEditing, setIsEditing] = useState(false);
  const [editValue, setEditValue] = useState(name);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [workspaces, setWorkspaces] = useState<Workspace[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [workspaceToDelete, setWorkspaceToDelete] = useState<Workspace | null>(null);

  const inputRef = useRef<HTMLInputElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const { isAuthenticated } = useAuth();
  const { workspaceId } = useParams<{ workspaceId?: string }>();
  const navigate = useNavigate();

  useEffect(() => {
    if (isEditing && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [isEditing]);

  // Update editValue when name prop changes (e.g., when switching workspaces)
  useEffect(() => {
    setEditValue(name);
  }, [name]);

  useEffect(() => {
    if (isAuthenticated && isDropdownOpen) {
      loadWorkspaces();
    }
  }, [isAuthenticated, isDropdownOpen]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsDropdownOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  const loadWorkspaces = async () => {
    try {
      setLoading(true);
      setError(null);
      const userWorkspaces = await WorkspaceService.getUserWorkspaces();
      setWorkspaces(userWorkspaces);
    } catch (err) {
      console.error('Failed to load workspaces:', err);
      setError(err instanceof Error ? err.message : 'Failed to load workspaces');
    } finally {
      setLoading(false);
    }
  };

  const handleWorkspaceNameClick = () => {
    if (!isAuthenticated) return;
    setIsEditing(true);
    setEditValue(name);
    setIsDropdownOpen(false);
  };

  const handleDropdownArrowClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!isAuthenticated) return;
    setIsDropdownOpen(!isDropdownOpen);
    setIsEditing(false);
  };

  const handleSave = () => {
    const trimmedValue = editValue.trim();
    if (trimmedValue && trimmedValue !== name) {
      onNameChange(trimmedValue);
    }
    setIsEditing(false);
  };

  const handleCancel = () => {
    setEditValue(name);
    setIsEditing(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleSave();
    } else if (e.key === 'Escape') {
      handleCancel();
    }
  };

  const handleBlur = () => {
    handleSave();
  };

  const handleWorkspaceClick = (workspace: Workspace) => {
    navigate(`/workspace/${workspace.id}`);
    setIsDropdownOpen(false);
  };

  const handleNewWorkspace = async () => {
    setIsDropdownOpen(false);
    if (onNewWorkspace) {
      try {
        await onNewWorkspace();
      } catch (error) {
        console.error('Failed to create new workspace:', error);
        // Fallback to home page if creation fails
        navigate('/');
      }
    } else {
      // Fallback behavior if no onNewWorkspace prop provided
      navigate('/');
    }
  };

  const handleDeleteClick = (e: React.MouseEvent, workspace: Workspace) => {
    e.stopPropagation();
    setWorkspaceToDelete(workspace);
    setShowDeleteModal(true);
  };

  const handleDeleteConfirm = async () => {
    if (!workspaceToDelete) return;

    try {
      await WorkspaceService.deleteWorkspace(workspaceToDelete.id);

      // Remove from local state
      setWorkspaces(workspaces.filter(w => w.id !== workspaceToDelete.id));

      // If we deleted the current workspace, navigate to another workspace or home
      if (workspaceId === workspaceToDelete.id) {
        const remainingWorkspaces = workspaces.filter(w => w.id !== workspaceToDelete.id);
        if (remainingWorkspaces.length > 0) {
          // Navigate to the most recently updated workspace
          navigate(`/workspace/${remainingWorkspaces[0].id}`);
        } else {
          // No workspaces left, go to home and create new one
          navigate('/');
          if (onNewWorkspace) {
            await onNewWorkspace();
          }
        }
      }

      setShowDeleteModal(false);
      setWorkspaceToDelete(null);
      setIsDropdownOpen(false);
    } catch (error) {
      console.error('Failed to delete workspace:', error);
      setError(error instanceof Error ? error.message : 'Failed to delete workspace');
    }
  };

  const handleDeleteCancel = () => {
    setShowDeleteModal(false);
    setWorkspaceToDelete(null);
  };

  const getSaveStatusIcon = () => {
    switch (saveStatus) {
      case 'saving':
      case 'pending':
        return (
          <div className="ml-2 flex items-center">
            <div className="w-3 h-3 border-2 border-gray-400 border-t-transparent rounded-full animate-spin"></div>
            <span className="ml-1 text-xs text-gray-500">Saving...</span>
          </div>
        );
      case 'error':
        return (
          <div className="ml-2 flex items-center" title={saveError || 'Save failed'}>
            <svg className="w-3 h-3 text-red-500" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
            </svg>
            <span className="ml-1 text-xs text-red-500">Error</span>
          </div>
        );
      case 'saved':
      default:
        return null;
    }
  };

  return (
    <div className="relative" ref={dropdownRef}>
      <div className="flex items-center">
        {isEditing ? (
          <input
            ref={inputRef}
            type="text"
            value={editValue}
            onChange={(e) => setEditValue(e.target.value)}
            onKeyDown={handleKeyDown}
            onBlur={handleBlur}
            className="bg-white border border-gray-300 rounded px-3 py-2 text-lg font-semibold text-gray-800 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        ) : (
          <div className="flex items-center">
            <div
              onClick={handleWorkspaceNameClick}
              className={`text-lg font-semibold text-gray-800 px-3 py-2 rounded transition-colors ${
                isAuthenticated
                  ? 'hover:text-gray-900 hover:bg-gray-100 cursor-pointer'
                  : 'cursor-default'
              }`}
              title={isAuthenticated ? 'Click to edit workspace name' : 'Login to edit workspace name'}
            >
              {name}
            </div>
            {isAuthenticated && (
              <button
                onClick={handleDropdownArrowClick}
                className="ml-1 p-1 rounded hover:bg-gray-100 transition-colors"
                title="Switch workspace"
              >
                <svg
                  className={`w-4 h-4 text-gray-500 transition-transform ${isDropdownOpen ? 'rotate-180' : ''}`}
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
              </button>
            )}
          </div>
        )}
        {isAuthenticated && getSaveStatusIcon()}
      </div>

      {/* Dropdown Menu */}
      {isDropdownOpen && (
        <div className="absolute top-full left-0 mt-1 bg-white border border-gray-200 rounded-lg shadow-lg z-50 min-w-64">
          <div className="p-2">
            <div className="flex items-center justify-between mb-2 px-2">
              <span className="text-sm font-medium text-gray-700">Workspaces</span>
              <button
                onClick={handleNewWorkspace}
                className="text-xs bg-gray-100 hover:bg-gray-200 text-gray-600 px-2 py-1 rounded transition-colors"
                title="Create new workspace"
              >
                <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                </svg>
              </button>
            </div>

            {loading && (
              <div className="text-xs text-gray-500 py-2 px-2">Loading workspaces...</div>
            )}

            {error && (
              <div className="text-xs text-red-500 py-2 px-2">{error}</div>
            )}

            {!loading && !error && (
              <div className="max-h-64 overflow-y-auto">
                {workspaces.length === 0 ? (
                  <div className="text-xs text-gray-500 py-2 px-2">No workspaces yet</div>
                ) : (
                  workspaces.map((workspace) => (
                    <div
                      key={workspace.id}
                      className={`text-sm px-2 py-2 rounded cursor-pointer transition-colors flex items-center justify-between group ${
                        workspaceId === workspace.id
                          ? 'bg-blue-100 text-blue-800 font-medium'
                          : 'text-gray-600 hover:bg-gray-100 hover:text-gray-800'
                      }`}
                    >
                      <div
                        onClick={() => handleWorkspaceClick(workspace)}
                        className="flex-1 truncate"
                        title={workspace.name}
                      >
                        {workspace.name}
                      </div>
                      <button
                        onClick={(e) => handleDeleteClick(e, workspace)}
                        className="ml-2 p-1 rounded opacity-0 group-hover:opacity-100 transition-opacity hover:bg-red-100 hover:text-red-600"
                        title="Delete workspace"
                      >
                        <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
                        </svg>
                      </button>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      <ConfirmationModal
        isOpen={showDeleteModal}
        onClose={handleDeleteCancel}
        onConfirm={handleDeleteConfirm}
        title="Delete Workspace"
        message={`Are you sure you want to delete "${workspaceToDelete?.name}"? This will permanently delete the workspace and all associated cart items. This action cannot be undone.`}
        confirmText="Delete"
        cancelText="Cancel"
        isDestructive={true}
      />
    </div>
  );
};

export default WorkspaceDropdown;