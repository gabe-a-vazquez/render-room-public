import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { WorkspaceService, Workspace } from '../../services/workspaceService';

const WorkspaceList: React.FC = () => {
  const { isAuthenticated } = useAuth();
  const { workspaceId } = useParams<{ workspaceId?: string }>();
  const navigate = useNavigate();
  const [workspaces, setWorkspaces] = useState<Workspace[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isAuthenticated) {
      loadWorkspaces();
    }
  }, [isAuthenticated]);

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

  const handleWorkspaceClick = (workspace: Workspace) => {
    navigate(`/workspace/${workspace.id}`);
  };

  const handleNewWorkspace = () => {
    navigate('/');
  };

  if (!isAuthenticated) {
    return null;
  }

  return (
    <div className="p-4 border-b border-gray-200">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-sm font-medium text-gray-700">Workspaces</h3>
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
        <div className="text-xs text-gray-500 py-2">Loading workspaces...</div>
      )}

      {error && (
        <div className="text-xs text-red-500 py-2">{error}</div>
      )}

      {!loading && !error && (
        <div className="space-y-1">
          {workspaces.length === 0 ? (
            <div className="text-xs text-gray-500 py-2">No workspaces yet</div>
          ) : (
            workspaces.map((workspace) => (
              <div
                key={workspace.id}
                onClick={() => handleWorkspaceClick(workspace)}
                className={`text-xs px-2 py-2 rounded cursor-pointer transition-colors truncate ${
                  workspaceId === workspace.id
                    ? 'bg-blue-100 text-blue-800 font-medium'
                    : 'text-gray-600 hover:bg-gray-100 hover:text-gray-800'
                }`}
                title={workspace.name}
              >
                {workspace.name}
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
};

export default WorkspaceList;