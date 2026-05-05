import { Navigate } from 'react-router-dom';
import useAuthStore from '../store/authStore';

function ProtectedRoute({ children, allowedRoles }) {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const hasRole = useAuthStore((state) => state.hasRole);
  const role = useAuthStore((state) => state.role);
  const isRefreshing = useAuthStore((state) => state.isRefreshing);

  // Show loading state while refreshing token
  if (isRefreshing) {
    return (
      <div style={{
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        height: '100vh'
      }}>
        <div style={{ textAlign: 'center' }}>
          <div style={{
            border: '4px solid #f3f3f3',
            borderTop: '4px solid #667eea',
            borderRadius: '50%',
            width: '50px',
            height: '50px',
            animation: 'spin 1s linear infinite',
            margin: '0 auto 20px'
          }}></div>
          <p style={{ color: '#666' }}>Обновление сессии...</p>
        </div>
      </div>
    );
  }

  // If not authenticated, redirect to login
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  // If allowedRoles is not specified, allow any authenticated user
  if (!allowedRoles || allowedRoles.length === 0) {
    return children;
  }

  // Check if user has one of the allowed roles
  if (!hasRole(allowedRoles)) {
    const currentRole = role;
    console.log('ProtectedRoute: Access denied. Current role:', currentRole, 'Required:', allowedRoles);
    
    return (
      <div style={{
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        height: '100vh',
        flexDirection: 'column',
        backgroundColor: '#f8f9fa'
      }}>
        <div style={{
          background: 'white',
          padding: '40px',
          borderRadius: '12px',
          boxShadow: '0 4px 20px rgba(0,0,0,0.1)',
          textAlign: 'center',
          maxWidth: '400px'
        }}>
          <h1 style={{ color: '#dc3545', marginBottom: '10px' }}>🚫 Доступ запрещён</h1>
          <p style={{ color: '#666', marginBottom: '20px' }}>
            У вас недостаточно прав для просмотра этой страницы.
          </p>
          <div style={{
            background: '#f8f9fa',
            padding: '15px',
            borderRadius: '8px',
            marginBottom: '20px',
            textAlign: 'left'
          }}>
            <p style={{ margin: '5px 0', color: '#666' }}>
              <strong>Ваша роль:</strong> <span style={{ color: currentRole === 'admin' ? '#28a745' : '#dc3545' }}>{currentRole || 'не определена'}</span>
            </p>
            <p style={{ margin: '5px 0', color: '#666' }}>
              <strong>Требуется:</strong> <span style={{ color: '#28a745' }}>{allowedRoles.join(' или ')}</span>
            </p>
          </div>
          <a href="/dashboard" style={{
            display: 'inline-block',
            padding: '12px 24px',
            background: '#007bff',
            color: 'white',
            textDecoration: 'none',
            borderRadius: '8px',
            fontWeight: '600'
          }}>
            ← Вернуться на главную
          </a>
        </div>
      </div>
    );
  }

  return children;
}

export default ProtectedRoute;
