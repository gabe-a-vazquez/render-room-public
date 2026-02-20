import { useAuth } from '../../hooks/useAuth'
import { signOut } from '../../lib/auth'

export const UserProfile = () => {
  const { user, loading } = useAuth()

  const handleSignOut = async () => {
    try {
      await signOut()
    } catch (error) {
      console.error('Failed to sign out:', error)
    }
  }

  if (loading) {
    return <div className="animate-pulse bg-gray-200 rounded-full w-8 h-8"></div>
  }

  if (!user) {
    return null
  }

  return (
    <div className="flex items-center gap-3">
      <img
        src={user.user_metadata?.avatar_url || '/default-avatar.png'}
        alt={user.user_metadata?.full_name || 'User'}
        className="w-8 h-8 rounded-full"
      />
      <div className="flex flex-col">
        <span className="text-sm font-medium">
          {user.user_metadata?.full_name || user.email}
        </span>
        <button
          onClick={handleSignOut}
          className="text-xs text-gray-500 hover:text-gray-700 text-left"
        >
          Sign out
        </button>
      </div>
    </div>
  )
}