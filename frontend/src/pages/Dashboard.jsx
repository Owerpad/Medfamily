import { useState, useEffect } from 'react';
import { reminderService, dailyLogService, medicationService } from '../services';
import useProfileStore from '../store/profileStore';
import useAuthStore from '../store/authStore';
import AddReminderModal from '../components/AddReminderModal';

function Dashboard() {
  const { activeProfileId } = useProfileStore();
  const hasRole = useAuthStore((state) => state.hasRole);
  const [reminders, setReminders] = useState([]);
  const [dailyLog, setDailyLog] = useState([]);
  const [medications, setMedications] = useState([]);
  const [showAddModal, setShowAddModal] = useState(false);
  const [today, setToday] = useState(new Date().toISOString().split('T')[0]);

  // Guest users cannot add reminders
  const canAddReminders = hasRole(['user', 'admin']);

  const fetchReminders = async () => {
    if (!activeProfileId) return;
    try {
      const res = await reminderService.getAll(activeProfileId);
      setReminders(res.data);
    } catch (err) {
      console.error('Error fetching reminders:', err);
    }
  };

  const fetchDailyLog = async () => {
    if (!activeProfileId) return;
    try {
      const res = await dailyLogService.getDailyLog(activeProfileId, today);
      setDailyLog(res.data);
    } catch (err) {
      console.error('Error fetching daily log:', err);
    }
  };

  const fetchMedications = async () => {
    try {
      const res = await medicationService.getAll();
      setMedications(res.data);
    } catch (err) {
      console.error('Error fetching medications:', err);
    }
  };

  useEffect(() => {
    fetchReminders();
    fetchDailyLog();
    fetchMedications();
  }, [activeProfileId, today]);

  const handleCheck = async (reminderId) => {
    try {
      await dailyLogService.check({
        reminder_id: reminderId,
        profile_id: activeProfileId,
        date: today,
        status: 'completed',
      });
      fetchDailyLog();
    } catch (err) {
      console.error('Error checking reminder:', err);
    }
  };

  const handleUncheck = async (reminderId) => {
    try {
      await dailyLogService.check({
        reminder_id: reminderId,
        profile_id: activeProfileId,
        date: today,
        status: 'skipped',
      });
      fetchDailyLog();
    } catch (err) {
      console.error('Error unchecking reminder:', err);
    }
  };

  const completedCount = dailyLog.filter((item) => item.is_completed).length;
  const totalCount = dailyLog.length;
  const progress = totalCount > 0 ? (completedCount / totalCount) * 100 : 0;

  return (
    <div className="dashboard">
      <div className="dashboard-header">
        <h1>Сегодня, {new Date().toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' })}</h1>
        {canAddReminders && (
          <button className="btn-primary" onClick={() => setShowAddModal(true)}>
            + Добавить напоминание
          </button>
        )}
      </div>

      <div className="progress-card">
        <div className="progress-info">
          <span>Прогресс за сегодня</span>
          <span>{completedCount} из {totalCount}</span>
        </div>
        <div className="progress-bar">
          <div className="progress-fill" style={{ width: `${progress}%` }}></div>
        </div>
      </div>

      <div className="reminders-list">
        <h2>Напоминания</h2>
        {dailyLog.length === 0 ? (
          <p className="empty-message">Нет напоминаний на сегодня</p>
        ) : (
          <ul>
            {dailyLog.map((item) => (
              <li key={item.id} className={`reminder-item ${item.is_completed ? 'completed' : ''}`}>
                <div className="reminder-info">
                  <span className="reminder-time">{item.time}</span>
                  <span className="reminder-med">{item.medication_name}</span>
                </div>
                <button
                  className={`check-btn ${item.is_completed ? 'checked' : ''}`}
                  onClick={() => item.is_completed ? handleUncheck(item.reminder_id) : handleCheck(item.reminder_id)}
                >
                  {item.is_completed ? '✓' : ''}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <AddReminderModal
        isOpen={showAddModal}
        onClose={() => setShowAddModal(false)}
        onAdded={() => {
          fetchReminders();
          fetchDailyLog();
        }}
        medications={medications}
        profileId={activeProfileId}
      />
    </div>
  );
}

export default Dashboard;
