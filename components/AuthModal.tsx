import React, { useState, FormEvent, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { CloseIcon } from './icons';

type AuthView = 'signin' | 'signup' | 'forgot-password' | 'reset-password';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialView?: AuthView;
}

const AuthModal: React.FC<AuthModalProps> = ({ isOpen, onClose, initialView = 'signin' }) => {
  const [view, setView] = useState(initialView);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [recoveryCode, setRecoveryCode] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const { login, signup, forgotPassword, resetPassword } = useAuth();

  useEffect(() => {
    setView(initialView);
  }, [initialView]);

  useEffect(() => {
    if (isOpen) {
      // Reset form state when modal opens
      setError('');
      setSuccess('');
      setEmail('');
      setPassword('');
      setRecoveryCode('');
    }
  }, [isOpen]);
  
  const switchView = (newView: AuthView) => {
    setView(newView);
    setError('');
    setSuccess('');
    setRecoveryCode('');
  }

  if (!isOpen) return null;

  const handleLoginSignupSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
        setError("Email and password are required.");
        return;
    }
    setError('');
    setSuccess('');
    setIsLoading(true);

    try {
        if (view === 'signin') {
            await login({ email, password });
        } else {
            await signup({ email, password });
        }
        onClose();
    } catch (err) {
        setError(err instanceof Error ? err.message : 'An unexpected error occurred.');
    } finally {
        setIsLoading(false);
    }
  };

  const handleForgotPasswordSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!email) {
      setError("Please enter your email address.");
      return;
    }
    setError('');
    setSuccess('');
    setIsLoading(true);

    try {
      const code = await forgotPassword(email);
      setSuccess(`For demo purposes, your recovery code is: ${code}`);
      setView('reset-password');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An unexpected error occurred.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleResetPasswordSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!recoveryCode || !password) {
      setError("Recovery code and a new password are required.");
      return;
    }
    setError('');
    setSuccess('');
    setIsLoading(true);

    try {
      await resetPassword(email, recoveryCode, password);
      setSuccess("Password reset successfully! You can now sign in.");
      setTimeout(() => {
        switchView('signin');
      }, 2000);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An unexpected error occurred.');
    } finally {
      setIsLoading(false);
    }
  };

  const renderContent = () => {
    if (view === 'forgot-password') {
      return (
        <>
          <h2 id="auth-modal-title" className="text-2xl font-bold text-center text-white mb-2">
            Reset Password
          </h2>
          <p className="text-center text-slate-400 mb-6">
            Enter your email to receive a recovery code.
          </p>
          <form onSubmit={handleForgotPasswordSubmit} className="space-y-4">
              <div>
                  <label htmlFor="email" className="block text-sm font-medium text-slate-300 mb-1">Email</label>
                  <input
                      id="email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full bg-slate-800 border border-slate-700 rounded-md px-3 py-2 text-sm text-slate-200 focus:ring-2 focus:ring-cyan-500 focus:outline-none"
                      required
                  />
              </div>
              <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full bg-cyan-600 text-white font-bold py-2.5 px-4 rounded-md hover:bg-cyan-500 disabled:bg-slate-700 disabled:cursor-not-allowed transition-all"
              >
                  {isLoading ? 'Sending...' : 'Send Recovery Code'}
              </button>
              <div className="text-center">
                <button type="button" onClick={() => switchView('signin')} className="text-sm text-cyan-400 hover:underline">Back to Sign In</button>
              </div>
          </form>
        </>
      );
    }
    
    if (view === 'reset-password') {
      return (
        <>
          <h2 id="auth-modal-title" className="text-2xl font-bold text-center text-white mb-2">
            Enter Recovery Code
          </h2>
          <p className="text-center text-slate-400 mb-6">
            Enter the code sent to <span className="font-semibold text-slate-200">{email}</span> and set a new password.
          </p>
          <form onSubmit={handleResetPasswordSubmit} className="space-y-4">
              <div>
                  <label htmlFor="recoveryCode" className="block text-sm font-medium text-slate-300 mb-1">Recovery Code</label>
                  <input
                      id="recoveryCode"
                      type="text"
                      value={recoveryCode}
                      onChange={(e) => setRecoveryCode(e.target.value)}
                      className="w-full bg-slate-800 border border-slate-700 rounded-md px-3 py-2 text-sm text-slate-200 focus:ring-2 focus:ring-cyan-500 focus:outline-none"
                      required
                  />
              </div>
              <div>
                  <label htmlFor="new-password"  className="block text-sm font-medium text-slate-300 mb-1">New Password</label>
                  <input
                      id="new-password"
                      type="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="w-full bg-slate-800 border border-slate-700 rounded-md px-3 py-2 text-sm text-slate-200 focus:ring-2 focus:ring-cyan-500 focus:outline-none"
                      required
                  />
              </div>
              <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full bg-cyan-600 text-white font-bold py-2.5 px-4 rounded-md hover:bg-cyan-500 disabled:bg-slate-700 disabled:cursor-not-allowed transition-all"
              >
                  {isLoading ? 'Resetting...' : 'Reset Password'}
              </button>
          </form>
        </>
      );
    }
    
    // Default: signin / signup
    return (
      <>
        <h2 id="auth-modal-title" className="text-2xl font-bold text-center text-white mb-2">
            {view === 'signin' ? 'Welcome Back' : 'Create Account'}
        </h2>
        <p className="text-center text-slate-400 mb-6">
            {view === 'signin' ? 'Sign in to continue.' : 'Get started with your own account.'}
        </p>

        <div className="flex border-b border-slate-700 mb-6">
            <button
                onClick={() => switchView('signin')}
                className={`flex-1 py-2 text-sm font-semibold transition-colors ${view === 'signin' ? 'text-cyan-400 border-b-2 border-cyan-400' : 'text-slate-400 hover:text-white'}`}
            >
                Sign In
            </button>
            <button
                onClick={() => switchView('signup')}
                className={`flex-1 py-2 text-sm font-semibold transition-colors ${view === 'signup' ? 'text-cyan-400 border-b-2 border-cyan-400' : 'text-slate-400 hover:text-white'}`}
            >
                Sign Up
            </button>
        </div>

        <form onSubmit={handleLoginSignupSubmit} className="space-y-4">
            <div>
                <label htmlFor="email" className="block text-sm font-medium text-slate-300 mb-1">Email</label>
                <input
                    id="email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full bg-slate-800 border border-slate-700 rounded-md px-3 py-2 text-sm text-slate-200 focus:ring-2 focus:ring-cyan-500 focus:outline-none"
                    required
                />
            </div>
            <div>
                <label htmlFor="password"  className="block text-sm font-medium text-slate-300 mb-1">Password</label>
                <input
                    id="password"
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full bg-slate-800 border border-slate-700 rounded-md px-3 py-2 text-sm text-slate-200 focus:ring-2 focus:ring-cyan-500 focus:outline-none"
                    required
                />
            </div>

            {view === 'signin' && (
              <div className="text-right">
                <button 
                  type="button" 
                  onClick={() => switchView('forgot-password')}
                  className="text-sm font-medium text-cyan-400 hover:underline"
                >
                  Forgot Password?
                </button>
              </div>
            )}

            <button
                type="submit"
                disabled={isLoading}
                className="w-full bg-cyan-600 text-white font-bold py-2.5 px-4 rounded-md hover:bg-cyan-500 disabled:bg-slate-700 disabled:cursor-not-allowed transition-all"
            >
                {isLoading ? (
                    <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white mx-auto"></div>
                ) : (
                    view === 'signin' ? 'Sign In' : 'Create Account'
                )}
            </button>
        </form>
      </>
    );
  };


  return (
    <div
      className="fixed inset-0 bg-black/70 z-40 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
    >
      <div className="relative w-full max-w-md bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl p-8 glass-card">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-slate-500 hover:text-white"
          aria-label="Close authentication modal"
        >
          <CloseIcon className="h-6 w-6" />
        </button>

        {error && <p className="mb-4 text-red-400 text-sm text-center bg-red-900/50 p-2 rounded-md border border-red-500/30">{error}</p>}
        {success && <p className="mb-4 text-green-300 text-sm text-center bg-green-900/50 p-2 rounded-md border border-green-500/30">{success}</p>}
        
        {renderContent()}

      </div>
    </div>
  );
};

export default AuthModal;