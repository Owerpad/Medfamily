import { useState, useEffect } from 'react';
import Calendar from 'react-calendar';
import 'react-calendar/dist/Calendar.css';
import { dailyLogService, reminderService, medicationService, profileService } from '../services/index';
import useProfileStore from '../store/profileStore';
import useAuthStore from '../store/authStore';
import AddReminderModal from '../components/AddReminderModal';

function CalendarPage() {
  const { activeProfileId, setProfiles } = useProfileStore();
  const { isAuthenticated } = useAuthStore();
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [dailyLog, setDailyLog] = useState([]);
  const [reminders, setReminders] = useState([]);
  const [medications, setMedications] = useState([]);
  const [showAddModal, setShowAddModal] = useState(false);
  const [isProfileLoading, setIsProfileLoading] = useState(false);
  const [hasLoadedProfiles, setHasLoadedProfiles] = useState(false);

  // Load profiles if not loaded and user is authenticated
  useEffect(() => {
    const loadProfiles = async () => {
      if (isAuthenticated && !activeProfileId && !isProfileLoading && !hasLoadedProfiles) {
        setIsProfileLoading(true);
        try {
          const res = await profileService.getAll();
          setProfiles(res.data);
          setHasLoadedProfiles(true);
        } catch (err) {
          console.error('Error loading profiles:', err);
        } finally {
          setIsProfileLoading(false);
        }
      }
    };

    loadProfiles();
  }, [isAuthenticated, activeProfileId, setProfiles, hasLoadedProfiles]);

  const fetchDailyLog = async (date) => {
    if (!activeProfileId) return;
    const dateStr = date.toISOString().split('T')[0];
    try {
      const res = await dailyLogService.getDailyLog(activeProfileId, dateStr);
      setDailyLog(res.data);
    } catch (err) {
      console.error('Error fetching daily log:', err);
    }
  };

  const fetchReminders = async () => {
    if (!activeProfileId) return;
    try {
      const res = await reminderService.getAll(activeProfileId);
      // Add debug logging to check data structure
      console.log('Reminders fetch result:', res);
      setReminders(res.data || []);
    } catch (err) {
      console.error('Error fetching reminders:', err);
      setReminders([]); // Ensure we always set an array
    }
  };

  const fetchMedications = async () => {
    try {
      const res = await medicationService.getAll();
      // Add debug logging to check data structure
      console.log('Medications fetch result:', res);
      if (res && res.data) {
        setMedications(res.data);
      } else {
        console.warn('Medications data is not in expected format:', res);
        setMedications([]);
      }
    } catch (err) {
      console.error('Error fetching medications:', err);
      setMedications([]);
    }
  };

  useEffect(() => {
    fetchDailyLog(selectedDate);
    fetchReminders();
    fetchMedications();
  }, [selectedDate, activeProfileId]);

  const handleDeleteReminder = async (reminderId) => {
    if (!confirm('Вы уверены, что хотите удалить это напоминание?')) return;

    try {
      await reminderService.delete(reminderId);
      fetchDailyLog(selectedDate);
      fetchReminders();
    } catch (err) {
      console.error('Error deleting reminder:', err);
      // Added more detailed error handling
      if (err.response) {
        console.error('Error response data:', err.response.data);
        alert(err.response.data.detail || 'Ошибка удаления напоминания');
      } else {
        alert('Ошибка удаления напоминания');
      }
    }
  };

  const completedCount = dailyLog.filter((item) => item.is_completed).length;
  const totalCount = dailyLog.length;

  const selectedDateStr = selectedDate.toISOString().split('T')[0];
  const isToday = selectedDateStr === new Date().toISOString().split('T')[0];
  const isFuture = selectedDate > new Date(new Date().toISOString().split('T')[0]);

  // Prevent showing modal if we don't have an active profile yet
  const handleShowAddModal = () => {
    if (!activeProfileId) {
      console.warn('Cannot open modal - no active profile');
      alert('Пожалуйста, выберите профиль перед созданием напоминания');
      return;
    }
    setShowAddModal(true);
  };

  return (
    <div className="calendar-page">
      <h1>Календарь приема лекарств</h1>
      <div className="calendar-container">
        <div className="calendar-wrapper">
          <Calendar
            onChange={setSelectedDate}
            value={selectedDate}
            locale="ru-RU"
            tileClassName={({ date }) => {
              const dateStr = date.toISOString().split('T')[0];
              const today = new Date().toISOString().split('T')[0];
              return dateStr === today ? 'today' : null;
            }}
          />
        </div>
        <div className="daily-log-panel">
          <div className="panel-header">
            <h2>
              {selectedDate.toLocaleDateString('ru-RU', {
                day: 'numeric',
                month: 'long',
                year: 'numeric',
              })}
            </h2>
            {isFuture && (
              <button 
                className="btn-primary btn-small" 
                onClick={handleShowAddModal}
                disabled={!activeProfileId || isProfileLoading}
              >
                {isProfileLoading ? 'Загрузка профиля...' : '+ Напоминание'}
              </button>
            )}
          </div>
          
          {totalCount > 0 && (
            <div className="day-summary">
              Выполнено: {completedCount} из {totalCount}
            </div>
          )}
          {dailyLog.length === 0 ? (
            <div className="empty-state">
              <p className="empty-message">Нет напоминаний на этот день</p>
              {isFuture && (
                <button 
                  className="btn-primary" 
                  onClick={handleShowAddModal}
                  disabled={!activeProfileId || isProfileLoading}
                >
                  {isProfileLoading ? 'Загрузка профиля...' : 'Добавить первое напоминание'}
                </button>
              )}
            </div>
          ) : (
            <ul className="day-reminders">
               {dailyLog.map((item) => {
                 const reminder = reminders.find(r => r.id === item.reminder_id);
                 // Проверка наличия напоминания перед отображением
                 if (!reminder) {
                   console.warn('Reminder not found for item:', item);
                   return null;
                 }
                 return (
                   <li key={item.id} className={`reminder-item ${item.is_completed ? 'completed' : ''}`}>
                     <div className="reminder-info">
                       <span className="reminder-time">{item.time}</span>
                       <span className="reminder-med">{item.medication_name}</span>
                       <span className={`status-badge ${item.is_completed ? 'completed' : 'pending'}`}>
                         {item.is_completed ? 'Принято' : 'Ожидается'}
                       </span>
                     </div>
                     {isFuture && reminder && (
                       <button
                         className="btn-delete"
                         onClick={() => handleDeleteReminder(reminder.id)}
                         title="Удалить напоминание"
                       >
                         🗑️
                       </button>
                     )}
                   </li>
                 );
               })}
            </ul>
          )}
          
          {!isFuture && !isToday && (
            <p className="info-message">
              ℹ️ Редактирование доступно только для будущих дат
            </p>
          )}
        </div>
      </div>

      <AddReminderModal
        isOpen={showAddModal}
        onClose={() => setShowAddModal(false)}
        onAdded={() => {
          fetchDailyLog(selectedDate);
          fetchReminders();
        }}
        medications={medications}
        profileId={activeProfileId}
        initialDate={selectedDateStr}
      />
    </div>
  );
}

export default CalendarPage;
