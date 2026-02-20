import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { WorkspaceService, Workspace } from '../services/workspaceService';
import { WorkspaceImageService } from '../services/workspaceImageService';
import { UserMenu } from '../components/UserMenu';

interface WorkspaceWithPreview extends Workspace {
  previewImageUrl?: string;
  imageCount: number;
}

export const Dashboard: React.FC = () => {
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const [workspaces, setWorkspaces] = useState<WorkspaceWithPreview[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const [editingWorkspaceId, setEditingWorkspaceId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState('');

  useEffect(() => {
    if (isAuthenticated) {
      loadWorkspaces();
    }
  }, [isAuthenticated]);

  useEffect(() => {
    const handleClickOutside = () => {
      if (openMenuId) {
        setOpenMenuId(null);
      }
    };

    document.addEventListener('click', handleClickOutside);
    return () => {
      document.removeEventListener('click', handleClickOutside);
    };
  }, [openMenuId]);

  const loadWorkspaces = async () => {
    try {
      setLoading(true);
      setError(null);
      const userWorkspaces = await WorkspaceService.getUserWorkspaces();

      // Load first image for each workspace
      const workspacesWithPreviews = await Promise.all(
        userWorkspaces.map(async (workspace) => {
          try {
            const images = await WorkspaceImageService.getWorkspaceImages(workspace.id);
            return {
              ...workspace,
              previewImageUrl: images.length > 0 ? images[0].current_image_url : undefined,
              imageCount: images.length,
            };
          } catch (err) {
            console.error(`Failed to load images for workspace ${workspace.id}:`, err);
            return {
              ...workspace,
              imageCount: 0,
            };
          }
        })
      );

      setWorkspaces(workspacesWithPreviews);
    } catch (err) {
      console.error('Failed to load workspaces:', err);
      setError(err instanceof Error ? err.message : 'Failed to load workspaces');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateWorkspace = async () => {
    try {
      const newWorkspace = await WorkspaceService.createWorkspace({
        name: 'Untitled Workspace',
      });
      navigate(`/workspace/${newWorkspace.id}`);
    } catch (err) {
      console.error('Failed to create workspace:', err);
      setError(err instanceof Error ? err.message : 'Failed to create workspace');
    }
  };

  const handleWorkspaceClick = (workspaceId: string) => {
    navigate(`/workspace/${workspaceId}`);
  };

  const handleDeleteWorkspace = async (workspaceId: string) => {
    if (!confirm('Are you sure you want to delete this workspace? This action cannot be undone.')) {
      return;
    }

    try {
      await WorkspaceService.deleteWorkspace(workspaceId);
      setWorkspaces(workspaces.filter(w => w.id !== workspaceId));
      setOpenMenuId(null);
    } catch (err) {
      console.error('Failed to delete workspace:', err);
      setError(err instanceof Error ? err.message : 'Failed to delete workspace');
    }
  };

  const handleStartEdit = (workspace: WorkspaceWithPreview) => {
    setEditingWorkspaceId(workspace.id);
    setEditingName(workspace.name);
    setOpenMenuId(null);
  };

  const handleSaveEdit = async (workspaceId: string) => {
    if (!editingName.trim()) {
      setEditingWorkspaceId(null);
      return;
    }

    try {
      await WorkspaceService.updateWorkspace(workspaceId, { name: editingName });
      setWorkspaces(workspaces.map(w =>
        w.id === workspaceId ? { ...w, name: editingName } : w
      ));
      setEditingWorkspaceId(null);
    } catch (err) {
      console.error('Failed to update workspace name:', err);
      setError(err instanceof Error ? err.message : 'Failed to update workspace name');
    }
  };

  const handleCancelEdit = () => {
    setEditingWorkspaceId(null);
    setEditingName('');
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  if (!isAuthenticated) {
    return null;
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="border-b border-gray-200 bg-white px-6 py-4">
        <div className="max-w-7xl mx-auto flex justify-between items-center">
          <h1 className="text-xl font-normal text-gray-800" style={{ fontFamily: "'Pacifico', cursive" }}>Render Room</h1>
          <UserMenu />
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-6 py-8">
        {/* Section Header */}
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-2xl font-normal text-gray-800">Recent workspaces</h2>
        </div>

        {/* Loading State */}
        {loading && (
          <div className="text-gray-600 text-center py-12">Loading workspaces...</div>
        )}

        {/* Error State */}
        {error && (
          <div className="text-red-600 text-center py-12 bg-red-50 rounded-lg">
            {error}
          </div>
        )}

        {/* Workspace Grid */}
        {!loading && !error && (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
            {/* Create New Workspace Card */}
            <button
              onClick={handleCreateWorkspace}
              className="aspect-[4/5] bg-white hover:bg-gray-50 border border-gray-200 rounded-lg transition-all duration-200 flex flex-col items-center justify-center group shadow-sm hover:shadow-md"
            >
              <div className="w-16 h-16 rounded-full bg-gray-100 group-hover:bg-gray-200 flex items-center justify-center mb-4 transition-colors">
                <svg className="w-8 h-8 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                </svg>
              </div>
              <span className="text-gray-700 text-base font-normal">Create new workspace</span>
            </button>

            {/* Workspace Cards */}
            {workspaces.map((workspace) => (
              <div
                key={workspace.id}
                className="aspect-[4/5] bg-white hover:bg-gray-50 border border-gray-200 rounded-lg transition-all duration-200 flex flex-col overflow-hidden text-left group relative shadow-sm hover:shadow-md cursor-pointer"
                onClick={() => handleWorkspaceClick(workspace.id)}
              >
                {/* Three-dot menu */}
                <div className="absolute top-3 right-3 opacity-0 group-hover:opacity-100 transition-opacity z-10">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setOpenMenuId(openMenuId === workspace.id ? null : workspace.id);
                    }}
                    className="w-8 h-8 rounded-full hover:bg-gray-100 flex items-center justify-center"
                  >
                    <svg className="w-5 h-5 text-gray-600" fill="currentColor" viewBox="0 0 24 24">
                      <circle cx="12" cy="5" r="2" />
                      <circle cx="12" cy="12" r="2" />
                      <circle cx="12" cy="19" r="2" />
                    </svg>
                  </button>

                  {/* Dropdown Menu */}
                  {openMenuId === workspace.id && (
                    <div className="absolute right-0 mt-2 w-48 bg-white rounded-lg shadow-lg border border-gray-200 py-1">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleStartEdit(workspace);
                        }}
                        className="w-full px-4 py-2 text-left text-sm text-gray-700 hover:bg-gray-100 flex items-center gap-2"
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                        </svg>
                        Rename
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteWorkspace(workspace.id);
                        }}
                        className="w-full px-4 py-2 text-left text-sm text-red-600 hover:bg-red-50 flex items-center gap-2"
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                        </svg>
                        Delete
                      </button>
                    </div>
                  )}
                </div>

                {/* Workspace Icon or Preview Image */}
                <div className="flex-1 flex items-center justify-center p-6 bg-gray-50">
                  {workspace.previewImageUrl ? (
                    <img
                      src={workspace.previewImageUrl}
                      alt={workspace.name}
                      className="w-full h-full object-contain"
                    />
                  ) : (
                    <div className="w-20 h-20 bg-[#8b7355] rounded-lg flex items-center justify-center transform -rotate-6 group-hover:rotate-0 transition-transform shadow-lg">
                      <svg className="w-12 h-12 text-[#f5f0e8]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={1.5}
                          d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z"
                        />
                      </svg>
                    </div>
                  )}
                </div>

                {/* Workspace Info */}
                <div className="p-4 border-t border-gray-200">
                  {editingWorkspaceId === workspace.id ? (
                    <div className="flex flex-col gap-2" onClick={(e) => e.stopPropagation()}>
                      <input
                        type="text"
                        value={editingName}
                        onChange={(e) => setEditingName(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            handleSaveEdit(workspace.id);
                          } else if (e.key === 'Escape') {
                            handleCancelEdit();
                          }
                        }}
                        className="w-full px-2 py-1 text-sm border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                        autoFocus
                      />
                      <div className="flex gap-2">
                        <button
                          onClick={() => handleSaveEdit(workspace.id)}
                          className="flex-1 px-2 py-1 text-sm bg-blue-600 text-white rounded hover:bg-blue-700"
                        >
                          Save
                        </button>
                        <button
                          onClick={handleCancelEdit}
                          className="flex-1 px-2 py-1 text-sm bg-gray-200 text-gray-700 rounded hover:bg-gray-300"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <h3 className="text-gray-800 text-base font-normal mb-1 truncate">
                        {workspace.name}
                      </h3>
                      <p className="text-gray-500 text-sm">
                        {formatDate(workspace.updated_at)} · {workspace.imageCount} {workspace.imageCount === 1 ? 'design' : 'designs'}
                      </p>
                    </>
                  )}
                </div>
              </div>
            ))}

            {/* Empty State */}
            {workspaces.length === 0 && (
              <div className="col-span-full text-center py-12">
                <p className="text-gray-600 mb-4">No workspaces yet</p>
                <button
                  onClick={handleCreateWorkspace}
                  className="px-6 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors"
                >
                  Create your first workspace
                </button>
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
};
