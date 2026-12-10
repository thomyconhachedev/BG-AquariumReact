import { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import './Login.css';

function Login() {
  const [mode, setMode] = useState('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [nombre, setNombre] = useState('');
  const [error, setError] = useState('');

  const { login, register } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from?.pathname || '/cuenta';

  const handleLogin = async (event) => {
    event.preventDefault();
    setError('');
    const result = await login(email, password);
    if (!result.success) {
      setError(result.error);
      return;
    }
    const rol = String(result.user.rol ?? '').toLowerCase();
    const esAdmin = rol === 'admin';
    let target = esAdmin ? '/admin' : '/cuenta';
    if (from && from !== '/login') {
      const fromEsAdmin = from.startsWith('/admin');
      const fromEsUsuario = from.startsWith('/cuenta');
      if ((esAdmin && !fromEsUsuario) || (!esAdmin && !fromEsAdmin)) {
        target = from;
      }
    }
    navigate(target, { replace: true });
  };

  const handleRegister = async (event) => {
    event.preventDefault();
    setError('');
    const result = await register({ nombre, email, password });
    if (!result.success) {
      setError(result.error);
      return;
    }
    setMode('login');
  };

  return (
    <div className="login-page">
      <Link to="/" className="login-back">
        ← Volver al inicio
      </Link>
      <div className="login-card">
        {mode === 'login' ? (
          <form onSubmit={handleLogin}>
            <h2>Iniciar sesión</h2>
            <input
              className="email form-control"
              type="email"
              placeholder="Correo..."
              value={email}
              onChange={(event) => setEmail(event.target.value)}
            />
            <input
              className="password form-control"
              type="password"
              placeholder="Contraseña..."
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
            <button className="btn_login" type="submit">
              Iniciar sesión
            </button>
            {error && <p className="login-error">{error}</p>}
            <p>
              ¿No tienes cuenta?{' '}
              <button
                type="button"
                className="login-link"
                onClick={() => {
                  setError('');
                  setMode('register');
                }}
              >
                Regístrate aquí
              </button>
            </p>
          </form>
        ) : (
          <form onSubmit={handleRegister} noValidate>
            <h2>Registrarse</h2>
            <input
              className="email form-control"
              type="email"
              placeholder="Correo..."
              value={email}
              onChange={(event) => setEmail(event.target.value)}
            />
            <input
              className="fullname form-control"
              type="text"
              placeholder="Nombre completo..."
              value={nombre}
              onChange={(event) => setNombre(event.target.value)}
            />
            <input
              className="password form-control"
              type="password"
              placeholder="Contraseña..."
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
            <button className="btn_register" type="submit">
              Registrarme
            </button>
            {error && <p className="login-error">{error}</p>}
            <p>
              ¿Ya tienes cuenta?{' '}
              <button
                type="button"
                className="login-link"
                onClick={() => {
                  setError('');
                  setMode('login');
                }}
              >
                Inicia sesión
              </button>
            </p>
          </form>
        )}
      </div>
    </div>
  );
}

export default Login;
