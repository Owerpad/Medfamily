import { Link, useNavigate, useLocation } from 'react-router-dom';
import useAuthStore from '../store/authStore';
import useProfileStore from '../store/profileStore';

function Navbar() {
  const { isAuthenticated, logout, role, hasRole } = useAuthStore();
  const { profiles, activeProfileId, setActiveProfile } = useProfileStore();
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const activeProfile = profiles.find((p) => p.id === activeProfileId);

  if (!isAuthenticated) return null;

  const isAdmin = role === 'admin';

  return (
    <nav className="navbar">
      <div className="navbar-brand">
        <Link to="/dashboard">💊 Моё здоровье</Link>
      </div>
      <div className="navbar-menu">
        <div className="profile-selector">
          <label>Профиль:</label>
          <select
            value={activeProfileId || ''}
            onChange={(e) => setActiveProfile(Number(e.target.value))}
          >
            {profiles.map((profile) => (
              <option key={profile.id} value={profile.id}>
                {profile.full_name}
              </option>
            ))}
          </select>
        </div>
        <ul className="nav-links">
          <li className={location.pathname === '/dashboard' ? 'active' : ''}>
            <Link to="/dashboard">Главная</Link>
          </li>
          <li className={location.pathname === '/calendar' ? 'active' : ''}>
            <Link to="/calendar">Календарь</Link>
          </li>
          <li className={location.pathname === '/family' ? 'active' : ''}>
            <Link to="/family">Семья</Link>
          </li>
          {isAdmin && (
            <li className={location.pathname === '/medications' ? 'active' : ''}>
              <Link to="/medications">Лекарства</Link>
            </li>
          )}
          {isAdmin && (
            <li className={location.pathname === '/admin/users' ? 'active' : ''}>
              <Link to="/admin/users">Админка</Link>
            </li>
          )}
        </ul>
        <div className="nav-right">
          {role && (
            <span className="role-badge" style={{
              fontSize: '12px',
              padding: '2px 8px',
              borderRadius: '12px',
              backgroundColor: role === 'admin' ? '#dc3545' : '#28a745',
              color: 'white',
              marginRight: '10px'
            }}>
              {role === 'admin' ? 'Admin' : 'User'}
            </span>
          )}
          <button className="btn-logout" onClick={handleLogout}>
            Выход
          </button>
        </div>
      </div>
    </nav>
  );
}

export default Navbar;
