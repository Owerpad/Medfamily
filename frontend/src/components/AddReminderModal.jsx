import { useState, useEffect } from 'react';
import Modal from 'react-modal';
import { reminderService } from '../services';

Modal.setAppElement('#root');

function AddReminderModal({ isOpen, onClose, onAdded, medications, profileId, initialDate }) {
  const [formData, setFormData] = useState({
    med_id: '',
    time: '',
    frequency: 'daily',
    start_date: new Date().toISOString().split('T')[0],
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Update start_date when initialDate prop changes
  useEffect(() => {
    if (initialDate) {
      setFormData(prev => ({ ...prev, start_date: initialDate }));
    }
  }, [initialDate]);

  // Debug the profileId prop
  useEffect(() => {
    console.log('AddReminderModal: profileId prop received =', profileId);
  }, [profileId]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    // Add detailed validation
    if (!formData.med_id) {
      setError('Выберите лекарство');
      return;
    }
    
    if (!formData.time) {
      setError('Укажите время приема');
      return;
    }

    // Validate that we have a profile ID to prevent sending null profile_id to API
    console.log('Attempting to create reminder with profileId:', profileId);
    if (!profileId) {
      setError('Пожалуйста, выберите профиль перед созданием напоминания');
      console.error('Attempted to create reminder without profile_id. ProfileId is:', profileId);
      return;
    }

    setLoading(true);
    setError('');

    try {
      // Debug: Log the data being sent
      console.log('Sending reminder data:', {
        ...formData,
        med_id: Number(formData.med_id),
        profile_id: profileId,
      });
      
      const reminderData = {
        ...formData,
        med_id: Number(formData.med_id),
        profile_id: profileId,
      };
      
      // Validate that we have valid data
      if (isNaN(reminderData.med_id) || !reminderData.profile_id) {
        const errorMsg = `Некорректные данные для напоминания: 
          med_id: ${reminderData.med_id}, 
          profile_id: ${reminderData.profile_id},
          formData.med_id: ${formData.med_id},
          profileId: ${profileId}`;
        console.error(errorMsg);
        throw new Error('Некорректные данные для напоминания');
      }
      
      const response = await reminderService.create(reminderData);
      console.log('Reminder created successfully:', response.data);
      onAdded();
      onClose();
      setFormData({
        med_id: '',
        time: '',
        frequency: 'daily',
        start_date: new Date().toISOString().split('T')[0],
      });
    } catch (err) {
      console.error('Error creating reminder:', err);
      console.error('Error details:', {
        message: err.message,
        response: err.response,
        status: err.status,
        data: err.data
      });
      
      let errorMessage = 'Ошибка создания напоминания';
      if (err.response?.data?.detail) {
        errorMessage = err.response.data.detail;
      } else if (err.response?.status) {
        errorMessage = `Ошибка ${err.response.status}`;
      } else if (err.message) {
        errorMessage = err.message;
      }
      
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onRequestClose={onClose}
      className="modal-content"
      overlayClassName="modal-overlay"
    >
      <div className="modal-header">
        <h2>Добавить напоминание</h2>
        <button className="modal-close" onClick={onClose}>×</button>
      </div>
      <form onSubmit={handleSubmit}>
        <div className="form-group">
          <label>Лекарство *</label>
          <select
            value={formData.med_id}
            onChange={(e) => setFormData({ ...formData, med_id: e.target.value })}
            required
          >
            <option value="">Выберите лекарство</option>
            {medications.map((med) => (
              <option key={med.id} value={med.id}>
                {med.name}
              </option>
            ))}
          </select>
        </div>
        <div className="form-group">
          <label>Время приема *</label>
          <input
            type="time"
            value={formData.time}
            onChange={(e) => setFormData({ ...formData, time: e.target.value })}
            required
          />
        </div>
        <div className="form-group">
          <label>Частота</label>
          <select
            value={formData.frequency}
            onChange={(e) => setFormData({ ...formData, frequency: e.target.value })}
          >
            <option value="daily">Ежедневно</option>
            <option value="weekly">Еженедельно</option>
            <option value="as_needed">По необходимости</option>
          </select>
        </div>
        <div className="form-group">
          <label>Дата начала</label>
          <input
            type="date"
            value={formData.start_date}
            onChange={(e) => setFormData({ ...formData, start_date: e.target.value })}
          />
        </div>
        {error && <div className="error-message">{error}</div>}
        <div className="modal-actions">
          <button type="button" className="btn-secondary" onClick={onClose}>
            Отмена
          </button>
          <button type="submit" className="btn-primary" disabled={loading}>
            {loading ? 'Сохранение...' : 'Сохранить'}
          </button>
        </div>
      </form>
    </Modal>
  );
}

export default AddReminderModal;
