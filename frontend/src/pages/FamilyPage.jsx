import { useState, useEffect } from 'react';
import { profileService } from '../services';
import useProfileStore from '../store/profileStore';
import useAuthStore from '../store/authStore';

function FamilyPage() {
  const { profiles, addProfile, updateProfile, removeProfile } = useProfileStore();
  const hasRole = useAuthStore((state) => state.hasRole);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [formData, setFormData] = useState({
    full_name: '',
    height: '',
    weight: '',
    gender: 'male',
  });
  const [error, setError] = useState('');

  // Guest users cannot edit profiles
  const canEdit = hasRole(['user', 'admin']);

  const fetchProfiles = async () => {
    try {
      const res = await profileService.getAll();
      // Store will be updated via Navbar, but we can also refresh local state
    } catch (err) {
      console.error('Error fetching profiles:', err);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    try {
      const data = {
        ...formData,
        height: formData.height ? parseFloat(formData.height) : null,
        weight: formData.weight ? parseFloat(formData.weight) : null,
      };

      if (editingId) {
        await profileService.update(editingId, data);
        updateProfile(editingId, data);
      } else {
        const res = await profileService.create(data);
        addProfile(res.data);
      }

      setShowForm(false);
      setEditingId(null);
      setFormData({ full_name: '', height: '', weight: '', gender: 'male' });
    } catch (err) {
      setError(err.response?.data?.detail || 'Ошибка сохранения профиля');
    }
  };

  const handleEdit = (profile) => {
    setFormData({
      full_name: profile.full_name,
      height: profile.height || '',
      weight: profile.weight || '',
      gender: profile.gender || 'male',
    });
    setEditingId(profile.id);
    setShowForm(true);
  };

  const handleDelete = async (id) => {
    if (!confirm('Вы уверены, что хотите удалить этот профиль?')) return;

    try {
      await profileService.delete(id);
      removeProfile(id);
    } catch (err) {
      alert(err.response?.data?.detail || 'Ошибка удаления профиля');
    }
  };

  const cancelForm = () => {
    setShowForm(false);
    setEditingId(null);
    setFormData({ full_name: '', height: '', weight: '', gender: 'male' });
  };

  return (
    <div className="family-page">
      <div className="page-header">
        <h1>Управление семьей</h1>
        {canEdit && (
          <button className="btn-primary" onClick={() => setShowForm(true)}>
            + Добавить члена семьи
          </button>
        )}
      </div>

      {showForm && (
        <div className="form-card">
          <h2>{editingId ? 'Редактировать профиль' : 'Новый профиль'}</h2>
          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label>ФИО *</label>
              <input
                type="text"
                value={formData.full_name}
                onChange={(e) => setFormData({ ...formData, full_name: e.target.value })}
                required
                placeholder="Иванов Иван Иванович"
              />
            </div>
            <div className="form-row">
              <div className="form-group">
                <label>Рост (см)</label>
                <input
                  type="number"
                  value={formData.height}
                  onChange={(e) => setFormData({ ...formData, height: e.target.value })}
                  placeholder="170"
                />
              </div>
              <div className="form-group">
                <label>Вес (кг)</label>
                <input
                  type="number"
                  value={formData.weight}
                  onChange={(e) => setFormData({ ...formData, weight: e.target.value })}
                  placeholder="70"
                />
              </div>
            </div>
            <div className="form-group">
              <label>Пол</label>
              <select
                value={formData.gender}
                onChange={(e) => setFormData({ ...formData, gender: e.target.value })}
              >
                <option value="male">Мужской</option>
                <option value="female">Женский</option>
                <option value="other">Другой</option>
              </select>
            </div>
            {error && <div className="error-message">{error}</div>}
            <div className="modal-actions">
              <button type="button" className="btn-secondary" onClick={cancelForm}>
                Отмена
              </button>
              <button type="submit" className="btn-primary">
                {editingId ? 'Сохранить' : 'Добавить'}
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="profiles-grid">
        {profiles.map((profile) => (
          <div key={profile.id} className={`profile-card ${profile.is_owner ? 'owner' : ''}`}>
            <div className="profile-header">
              <div className="profile-avatar">
                {profile.full_name.charAt(0).toUpperCase()}
              </div>
              <div className="profile-info">
                <h3>{profile.full_name}</h3>
                {profile.is_owner && <span className="owner-badge">Вы</span>}
              </div>
            </div>
            <div className="profile-stats">
              {profile.height && <span>📏 {profile.height} см</span>}
              {profile.weight && <span>⚖️ {profile.weight} кг</span>}
              {profile.gender && (
                <span>
                  {profile.gender === 'male' ? '👨' : profile.gender === 'female' ? '👩' : '👤'}
                </span>
              )}
            </div>
            {!profile.is_owner && canEdit && (
              <div className="profile-actions">
                <button className="btn-small" onClick={() => handleEdit(profile)}>
                  Редактировать
                </button>
                <button className="btn-small btn-danger" onClick={() => handleDelete(profile.id)}>
                  Удалить
                </button>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

export default FamilyPage;
