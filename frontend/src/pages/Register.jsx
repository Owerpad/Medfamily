import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { authService } from '../services';

function Register() {
  const [login, setLogin] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [role, setRole] = useState('user');
  const [pinCode, setPinCode] = useState('');
  // Profile fields
  const [age, setAge] = useState('');
  const [gender, setGender] = useState('');
  const [height, setHeight] = useState('');
  const [weight, setWeight] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (password !== confirmPassword) {
      setError('Пароли не совпадают');
      return;
    }

    if (password.length < 4) {
      setError('Пароль должен быть не менее 4 символов');
      return;
    }

    // Validate pin code for admin role
    if (role === 'admin' && pinCode !== '0000') {
      setError('Неверный PIN-код для роли администратора');
      return;
    }

    // Validate profile fields
    if (age && (age < 1 || age > 120)) {
      setError('Возраст должен быть от 1 до 120 лет');
      return;
    }
    if (height && (height < 50 || height > 250)) {
      setError('Рост должен быть от 50 до 250 см');
      return;
    }
    if (weight && (weight < 20 || weight > 300)) {
      setError('Вес должен быть от 20 до 300 кг');
      return;
    }

    setLoading(true);

    try {
      await authService.register(login, password, role, role === 'admin' ? pinCode : null, {
        age: age || null,
        gender: gender || null,
        height: height || null,
        weight: weight || null
      });
      navigate('/login');
    } catch (err) {
      setError(err.response?.data?.detail || 'Ошибка регистрации');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-container">
      <div className="auth-card">
        <h1>Моё здоровье</h1>
        <h2>Регистрация</h2>
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Логин</label>
            <input
              type="text"
              value={login}
              onChange={(e) => setLogin(e.target.value)}
              required
              placeholder="Придумайте логин"
            />
          </div>
          <div className="form-group">
            <label>Пароль</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              placeholder="Придумайте пароль"
            />
          </div>
          <div className="form-group">
            <label>Подтверждение пароля</label>
            <input
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
              placeholder="Повторите пароль"
            />
          </div>
          <div className="form-group">
            <label>Роль</label>
            <select
              value={role}
              onChange={(e) => setRole(e.target.value)}
              required
            >
              <option value="user">Пользователь</option>
              <option value="admin">Администратор</option>
            </select>
          </div>
          {role === 'admin' && (
            <div className="form-group">
              <label>PIN-код</label>
              <input
                type="password"
                value={pinCode}
                onChange={(e) => setPinCode(e.target.value)}
                placeholder="Введите PIN-код (0000)"
                maxLength="4"
                pattern="[0-9]{4}"
              />
            </div>
          )}

          <div className="form-divider">Профиль (необязательно)</div>

          <div className="form-row">
            <div className="form-group">
              <label>Возраст</label>
              <input
                type="number"
                value={age}
                onChange={(e) => setAge(e.target.value)}
                placeholder="25"
                min="1"
                max="120"
              />
            </div>
            <div className="form-group">
              <label>Пол</label>
              <select
                value={gender}
                onChange={(e) => setGender(e.target.value)}
              >
                <option value="">Не указан</option>
                <option value="male">Мужской</option>
                <option value="female">Женский</option>
                <option value="other">Другой</option>
              </select>
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>Рост (см)</label>
              <input
                type="number"
                value={height}
                onChange={(e) => setHeight(e.target.value)}
                placeholder="175"
                min="50"
                max="250"
              />
            </div>
            <div className="form-group">
              <label>Вес (кг)</label>
              <input
                type="number"
                value={weight}
                onChange={(e) => setWeight(e.target.value)}
                placeholder="70"
                min="20"
                max="300"
              />
            </div>
          </div>

          {error && <div className="error-message">{error}</div>}
          <button type="submit" className="btn-primary" disabled={loading}>
            {loading ? 'Регистрация...' : 'Зарегистрироваться'}
          </button>
        </form>
        <p className="auth-link">
          Уже есть аккаунт? <Link to="/login">Войти</Link>
        </p>
      </div>
    </div>
  );
}

export default Register;
