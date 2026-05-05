import { useState, useEffect } from 'react';
import { medicationService } from '../services';

function MedicationsPage() {
  const [medications, setMedications] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [showAddForm, setShowAddForm] = useState(false);
  const [newMedName, setNewMedName] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const fetchMedications = async () => {
    try {
      const res = await medicationService.getAll();
      setMedications(res.data);
    } catch (err) {
      console.error('Error fetching medications:', err);
    }
  };

  useEffect(() => {
    fetchMedications();
  }, []);

  // Filter medications by search query
  const filteredMeds = medications.filter(med =>
    med.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleAdd = async (e) => {
    e.preventDefault();
    if (!newMedName.trim()) return;

    setLoading(true);
    setError('');

    try {
      await medicationService.create({ name: newMedName.trim() });
      setNewMedName('');
      setShowAddForm(false);
      fetchMedications();
    } catch (err) {
      setError(err.response?.data?.detail || 'Ошибка добавления лекарства');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id) => {
    if (!confirm('Вы уверены, что хотите удалить это лекарство?')) return;

    try {
      await medicationService.delete(id);
      fetchMedications();
    } catch (err) {
      alert(err.response?.data?.detail || 'Ошибка удаления лекарства');
    }
  };

  return (
    <div className="medications-page">
      <div className="page-header">
        <h1>Справочник лекарств</h1>
        <button className="btn-primary" onClick={() => setShowAddForm(true)}>
          + Добавить лекарство
        </button>
      </div>

      {showAddForm && (
        <div className="form-card">
          <h2>Новое лекарство</h2>
          <form onSubmit={handleAdd}>
            <div className="form-group">
              <label>Название *</label>
              <input
                type="text"
                value={newMedName}
                onChange={(e) => setNewMedName(e.target.value)}
                required
                placeholder="Например: Аспирин"
                autoFocus
              />
            </div>
            {error && <div className="error-message">{error}</div>}
            <div className="modal-actions">
              <button type="button" className="btn-secondary" onClick={() => setShowAddForm(false)}>
                Отмена
              </button>
              <button type="submit" className="btn-primary" disabled={loading}>
                {loading ? 'Добавление...' : 'Добавить'}
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="search-container">
        <input
          type="text"
          className="search-input"
          placeholder="Поиск лекарств..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
        />
        {searchQuery && (
          <button
            className="search-clear-btn"
            onClick={() => setSearchQuery('')}
            title="Очистить поиск"
          >
            ✕
          </button>
        )}
      </div>

      <div className="medications-table">
        <table>
          <thead>
            <tr>
              <th>Название</th>
              <th>Действия</th>
            </tr>
          </thead>
          <tbody>
            {filteredMeds.length === 0 ? (
              <tr>
                <td colSpan="2" className="empty-state">
                  {searchQuery ? 'Лекарства не найдены' : 'Список лекарств пуст'}
                </td>
              </tr>
            ) : (
              filteredMeds.map((med) => (
                <tr key={med.id}>
                  <td>{med.name}</td>
                  <td>
                    <button
                      className="btn-small btn-danger"
                      onClick={() => handleDelete(med.id)}
                    >
                      Удалить
                    </button>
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

export default MedicationsPage;
