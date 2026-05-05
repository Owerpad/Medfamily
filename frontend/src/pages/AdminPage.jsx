import { useState, useEffect } from 'react';
import { authService } from '../services';
import useAuthStore from '../store/authStore';

function AdminPage() {
  const [users, setUsers] = useState([]);
  const [filteredUsers, setFilteredUsers] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState('all'); // 'all', 'admin', 'user'
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [deletingId, setDeletingId] = useState(null);
  
  // Sorting state
  const [sortConfig, setSortConfig] = useState({ key: 'id', direction: 'asc' });
  
  const currentUser = useAuthStore((state) => state.user);
  const role = useAuthStore((state) => state.role);

  // Debug log
  useEffect(() => {
    console.log('AdminPage: role =', role, ', currentUser =', currentUser);
  }, [role, currentUser]);

  useEffect(() => {
    loadUsers();
  }, []);

  useEffect(() => {
    const query = searchQuery.toLowerCase();
    let filtered = (Array.isArray(users) ? users : []).filter(user => {
      // Поиск по имени
      const matchesSearch = searchQuery.trim() === '' ||
        user.login.toLowerCase().includes(query) ||
        user.role.toLowerCase().includes(query);
      // Фильтр по роли
      const matchesRole = roleFilter === 'all' || user.role === roleFilter;
      return matchesSearch && matchesRole;
    });
    
    // Sorting
    if (sortConfig.key) {
      filtered.sort((a, b) => {
        let aVal = a[sortConfig.key];
        let bVal = b[sortConfig.key];
        
        // Handle null/undefined values
        if (aVal === null || aVal === undefined) aVal = '';
        if (bVal === null || bVal === undefined) bVal = '';
        
        // Convert to comparable values
        if (typeof aVal === 'string') aVal = aVal.toLowerCase();
        if (typeof bVal === 'string') bVal = bVal.toLowerCase();
        
        if (aVal < bVal) return sortConfig.direction === 'asc' ? -1 : 1;
        if (aVal > bVal) return sortConfig.direction === 'asc' ? 1 : -1;
        return 0;
      });
    }
    
    setFilteredUsers(filtered);
  }, [searchQuery, roleFilter, users, sortConfig]);

  const loadUsers = async () => {
    try {
      const response = await authService.getAllUsers();
      console.log('loadUsers response:', response);
      console.log('loadUsers response.data:', response.data);

      // Handle both array and {data: array} responses
      const usersData = Array.isArray(response.data) ? response.data : (response.data?.users || []);

      setUsers(usersData);
      setFilteredUsers(usersData);
    } catch (err) {
      console.error('loadUsers error:', err);
      setError(err.response?.data?.detail || 'Ошибка загрузки пользователей');
    } finally {
      setLoading(false);
    }
  };

  const handleSort = (key) => {
    setSortConfig(prevConfig => ({
      key,
      direction: prevConfig.key === key && prevConfig.direction === 'asc' ? 'desc' : 'asc'
    }));
  };

  const getSortIcon = (columnKey) => {
    if (sortConfig.key !== columnKey) return '↕️';
    return sortConfig.direction === 'asc' ? '↑' : '↓';
  };

  const handleRoleChange = async (userId, newRole) => {
    setSuccess('');
    setError('');
    try {
      await authService.updateUserRole(userId, newRole);
      setSuccess('✅ Роль пользователя обновлена');
      loadUsers();
    } catch (err) {
      setError(err.response?.data?.detail || 'Ошибка обновления роли');
    }
  };

  const handleDeleteUser = async (userId, userLogin) => {
    if (!confirm(`Вы уверены, что хотите удалить пользователя "${userLogin}"?\n\nЭто действие нельзя отменить!`)) {
      return;
    }

    setSuccess('');
    setError('');
    setDeletingId(userId);

    try {
      await authService.deleteUser(userId);
      setSuccess(`✅ Пользователь "${userLogin}" успешно удалён`);
      loadUsers();
    } catch (err) {
      setError(err.response?.data?.detail || 'Ошибка удаления пользователя');
    } finally {
      setDeletingId(null);
    }
  };

  const canDeleteUser = (user) => {
    // Cannot delete yourself
    if (currentUser && user.id === currentUser.id) return false;
    // Cannot delete the last admin
    if (user.role === 'admin') {
      const adminCount = (Array.isArray(users) ? users : []).filter(u => u.role === 'admin').length;
      if (adminCount <= 1) return false;
    }
    return true;
  };

  const getRoleBadgeStyle = (userRole) => {
    const styles = {
      admin: { background: 'linear-gradient(135deg, #dc3545 0%, #c82333 100%)', color: '#fff' },
      user: { background: 'linear-gradient(135deg, #28a745 0%, #218838 100%)', color: '#fff' }
    };
    return styles[userRole] || styles.user;
  };

  const getRoleIcon = (userRole) => {
    const icons = {
      admin: '👑',
      user: '👤'
    };
    return icons[userRole] || '👤';
  };

  if (loading) {
    return (
      <div className="admin-page">
        <div className="loading-container">
          <div className="spinner"></div>
          <p>Загрузка пользователей...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="admin-page">
      <div className="admin-header">
        <div className="header-content">
          <h1>🔐 Управление пользователями</h1>
          <p className="admin-subtitle">
            Всего пользователей: <strong>{users.length}</strong>
          </p>
        </div>
        <div className="header-stats">
          <div
            className="stat-card stat-admin clickable"
            onClick={() => setRoleFilter('admin')}
            style={{ cursor: 'pointer' }}
            title="Показать только Admin"
          >
            <span className="stat-number">{(Array.isArray(users) ? users : []).filter(u => u.role === 'admin').length}</span>
            <span className="stat-label">Admin</span>
          </div>
          <div
            className="stat-card stat-user clickable"
            onClick={() => setRoleFilter('user')}
            style={{ cursor: 'pointer' }}
            title="Показать только User"
          >
            <span className="stat-number">{(Array.isArray(users) ? users : []).filter(u => u.role === 'user').length}</span>
            <span className="stat-label">User</span>
          </div>
        </div>
      </div>

      {error && (
        <div className="alert alert-error">
          <span className="alert-icon">⚠️</span>
          {error}
        </div>
      )}
      
      {success && (
        <div className="alert alert-success">
          <span className="alert-icon">✅</span>
          {success}
        </div>
      )}

      <div className="search-container">
        <div className="search-box">
          <span className="search-icon">🔍</span>
          <input
            type="text"
            className="search-input"
            placeholder="Поиск по логину или роли..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
          {searchQuery && (
            <button
              className="search-clear"
              onClick={() => setSearchQuery('')}
            >
              ✕
            </button>
          )}
        </div>
        <div className="search-results-info">
          Найдено: <strong>{filteredUsers.length}</strong> из {users.length}
        </div>
      </div>

      <div className="role-filter-container">
        <label className="role-filter-label">Фильтр по роли:</label>
        <select
          className="role-filter-select"
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value)}
        >
          <option value="all">Все пользователи</option>
          <option value="admin">Admin</option>
          <option value="user">User</option>
        </select>
        {roleFilter !== 'all' && (
          <button
            className="role-filter-clear"
            onClick={() => setRoleFilter('all')}
            title="Сбросить фильтр"
          >
            ✕
          </button>
        )}
      </div>

      <div className="users-table-container">
        <table className="users-table">
          <thead>
            <tr>
              <th onClick={() => handleSort('id')} className="sortable-th" title="Сортировать по ID">
                <span className="th-content">
                  <span className="th-icon">📋</span>
                  ID
                  <span className="sort-icon">{getSortIcon('id')}</span>
                </span>
              </th>
              <th onClick={() => handleSort('login')} className="sortable-th" title="Сортировать по логину">
                <span className="th-content">
                  <span className="th-icon">👤</span>
                  Логин
                  <span className="sort-icon">{getSortIcon('login')}</span>
                </span>
              </th>
              <th onClick={() => handleSort('role')} className="sortable-th" title="Сортировать по роли">
                <span className="th-content">
                  <span className="th-icon">🎭</span>
                  Роль
                  <span className="sort-icon">{getSortIcon('role')}</span>
                </span>
              </th>
              <th onClick={() => handleSort('age')} className="sortable-th" title="Сортировать по возрасту">
                <span className="th-content">
                  <span className="th-icon">🎂</span>
                  Возраст
                  <span className="sort-icon">{getSortIcon('age')}</span>
                </span>
              </th>
              <th onClick={() => handleSort('gender')} className="sortable-th" title="Сортировать по полу">
                <span className="th-content">
                  <span className="th-icon">⚤</span>
                  Пол
                  <span className="sort-icon">{getSortIcon('gender')}</span>
                </span>
              </th>
              <th onClick={() => handleSort('height')} className="sortable-th" title="Сортировать по росту">
                <span className="th-content">
                  <span className="th-icon">📏</span>
                  Рост
                  <span className="sort-icon">{getSortIcon('height')}</span>
                </span>
              </th>
              <th onClick={() => handleSort('weight')} className="sortable-th" title="Сортировать по весу">
                <span className="th-content">
                  <span className="th-icon">⚖️</span>
                  Вес
                  <span className="sort-icon">{getSortIcon('weight')}</span>
                </span>
              </th>
              <th>
                <span className="th-content">
                  <span className="th-icon">⚙️</span>
                  Действия
                </span>
              </th>
            </tr>
          </thead>
          <tbody>
            {filteredUsers.length === 0 ? (
              <tr>
                <td colSpan="8" className="empty-state">
                  <div className="empty-content">
                    <span className="empty-icon">🔍</span>
                    <p>Пользователи не найдены</p>
                  </div>
                </td>
              </tr>
            ) : (
              filteredUsers.map((user) => (
                <tr key={user.id} className="user-row">
                  <td className="user-id">#{user.id}</td>
                  <td className="user-login">
                    <div className="login-cell">
                      <span className="login-avatar">
                        {getRoleIcon(user.role)}
                      </span>
                      <span className="login-text">{user.login}</span>
                    </div>
                  </td>
                  <td className="user-role">
                    <span
                      className="role-badge"
                      style={getRoleBadgeStyle(user.role)}
                    >
                      {getRoleIcon(user.role)} {user.role === 'admin' ? 'Admin' : 'User'}
                    </span>
                  </td>
                  <td className="user-age">{user.age || '—'}</td>
                  <td className="user-gender">
                    {user.gender === 'male' ? '♂' : user.gender === 'female' ? '♀' : user.gender === 'other' ? '⚥' : '—'}
                  </td>
                  <td className="user-height">{user.height ? `${user.height} см` : '—'}</td>
                  <td className="user-weight">{user.weight ? `${user.weight} кг` : '—'}</td>
                  <td className="user-actions">
                    <div className="action-cell">
                      <select
                        className="role-select"
                        value={user.role}
                        onChange={(e) => handleRoleChange(user.id, e.target.value)}
                        title="Изменить роль"
                      >
                        <option value="user">👤 User</option>
                        <option value="admin">👑 Admin</option>
                      </select>
                      <button
                        className={`btn-delete-user ${deletingId === user.id ? 'deleting' : ''}`}
                        onClick={() => handleDeleteUser(user.id, user.login)}
                        disabled={!canDeleteUser(user) || deletingId === user.id}
                        title={
                          currentUser && user.id === currentUser.id ? 'Нельзя удалить себя' :
                          user.role === 'admin' && (Array.isArray(users) ? users : []).filter(u => u.role === 'admin').length <= 1 ? 'Нельзя удалить последнего админа' :
                          'Удалить пользователя'
                        }
                      >
                        {deletingId === user.id ? '⏳' : '🗑️'}
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default AdminPage;
