import { useAuth } from '../../hooks/useAuth'
import { LoginButton } from './LoginButton'
import { UserProfile } from './UserProfile'

export const AuthWrapper = () => {
  const { isAuthenticated, loading } = useAuth()

  if (loading) {
    return <div className="animate-pulse bg-gray-200 rounded-lg w-32 h-10"></div>
  }

  return isAuthenticated ? <UserProfile /> : <LoginButton />
}