import { useState, useRef, useEffect } from 'react';
import { useAuth } from '../../hooks/useAuth';

export type SaveStatus = 'saved' | 'saving' | 'error' | 'pending';

interface EditableWorkspaceNameProps {
  name: string;
  onNameChange: (newName: string) => void;
  saveStatus?: SaveStatus;
  saveError?: string | null;
}

const EditableWorkspaceName: React.FC<EditableWorkspaceNameProps> = ({
  name,
  onNameChange,
  saveStatus = 'saved',
  saveError
}) => {
  const [isEditing, setIsEditing] = useState(false);
  const [editValue, setEditValue] = useState(name);
  const inputRef = useRef<HTMLInputElement>(null);
  const { isAuthenticated } = useAuth();

  useEffect(() => {
    if (isEditing && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [isEditing]);

  const handleClick = () => {
    if (!isAuthenticated) return; // Only allow editing if logged in
    setIsEditing(true);
    setEditValue(name);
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
        <>
          <div
            onClick={handleClick}
            className={`text-lg font-semibold text-gray-800 px-3 py-2 rounded transition-colors ${
              isAuthenticated
                ? 'hover:text-gray-900 hover:bg-gray-100 cursor-pointer'
                : 'cursor-default'
            }`}
            title={isAuthenticated ? 'Click to edit workspace name' : 'Login to edit workspace name'}
          >
            {name}
          </div>
          {isAuthenticated && getSaveStatusIcon()}
        </>
      )}
    </div>
  );
};

export default EditableWorkspaceName;