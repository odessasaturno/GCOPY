import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { supabase } from '../services/supabaseClient';
import { useModal } from '../hooks/useModal';

const Auth: React.FC = () => {
  const [loading, setLoading] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isSignUp, setIsSignUp] = useState(false);
  const [termsAccepted, setTermsAccepted] = useState(false);
  const { showAlert } = useModal();
  const navigate = useNavigate();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) {
      showAlert(error.error_description || error.message, 'Error de Inicio de Sesión');
    }
    setLoading(false);
  };

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!termsAccepted) {
        showAlert('Debes aceptar los términos y condiciones para registrarte.', 'Acuerdo Requerido');
        return;
    }
    setLoading(true);
    const { error } = await supabase.auth.signUp({ email, password });
    if (error) {
        showAlert(error.error_description || error.message, 'Error de Registro');
    } else {
        navigate('/verify-email');
    }
    setLoading(false);
  }

  return (
    <div className="flex flex-col items-center justify-center py-12">
      <div className="w-full max-w-md bg-dark-800 rounded-lg shadow-lg p-8 border border-dark-700">
        {isSignUp ? (
            <h1 className="text-3xl font-bold text-center text-brand-orange-500 mb-2">
                Create an Account
            </h1>
        ) : (
            <div className="flex justify-center mb-4">
                <img 
                    src="https://live.staticflickr.com/65535/54839450057_ceec83f7b5_b.jpg" 
                    alt="Welcome Back"
                    className="h-10 w-auto object-contain"
                />
            </div>
        )}
        <p className="text-center text-gray-400 mb-6">
            {isSignUp ? 'Join Goryhub today.' : 'Sign in to continue.'}
        </p>
        <form onSubmit={isSignUp ? handleSignUp : handleLogin}>
          <div className="mb-4">
            <label className="block text-gray-300 text-sm font-bold mb-2" htmlFor="email">
              Email
            </label>
            <input
              className="w-full bg-dark-700 border border-dark-600 rounded-lg px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-brand-orange-500"
              id="email"
              type="email"
              placeholder="Your email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          <div className="mb-6">
            <label className="block text-gray-300 text-sm font-bold mb-2" htmlFor="password">
              Password
            </label>
            <input
              className="w-full bg-dark-700 border border-dark-600 rounded-lg px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-brand-orange-500"
              id="password"
              type="password"
              placeholder="********"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>

          {isSignUp && (
            <div className="mb-6">
              <label className="flex items-start text-gray-400">
                <input
                  type="checkbox"
                  checked={termsAccepted}
                  onChange={(e) => setTermsAccepted(e.target.checked)}
                  className="h-5 w-5 mt-0.5 rounded border-dark-600 bg-dark-700 text-brand-orange-500 focus:ring-brand-orange-500 focus:ring-offset-dark-800 shrink-0"
                />
                <span className="ml-3 text-sm">
                  Acepto los{' '}
                  <Link to="/terms" className="underline text-brand-orange-500 hover:text-brand-orange-600">Términos y Condiciones</Link>,{' '}
                  <Link to="/privacy" className="underline text-brand-orange-500 hover:text-brand-orange-600">Política de Privacidad</Link>, y{' '}
                  <Link to="/dmca" className="underline text-brand-orange-500 hover:text-brand-orange-600">Política DMCA</Link>.
                </span>
              </label>
            </div>
          )}

          <div className="flex items-center justify-between">
            <button
              className="w-full bg-brand-orange-500 hover:bg-brand-orange-600 text-white font-bold py-2 px-4 rounded-lg focus:outline-none focus:shadow-outline transition-colors disabled:bg-dark-600 disabled:cursor-not-allowed"
              type="submit"
              disabled={loading || (isSignUp && !termsAccepted)}
            >
              {loading ? 'Cargando...' : isSignUp ? 'Crear Cuenta' : 'Iniciar Sesión'}
            </button>
          </div>
        </form>
        <p className="text-center text-gray-400 text-sm mt-6">
          {isSignUp ? '¿Ya tienes una cuenta?' : "¿No tienes una cuenta?"}{' '}
          <button onClick={() => setIsSignUp(!isSignUp)} className="font-bold text-brand-orange-500 hover:text-brand-orange-600">
            {isSignUp ? 'Iniciar Sesión' : 'Crear Cuenta'}
          </button>
        </p>
      </div>
    </div>
  );
};

export default Auth;