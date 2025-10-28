
import React, { createContext, useContext, useState, ReactNode, useMemo, useCallback } from 'react';
import useLocalStorage from '../hooks/useLocalStorage';
import { type User } from '../types';

interface RecoveryToken {
  email: string;
  code: string;
  expiry: number;
}

interface AuthContextType {
  currentUser: User | null;
  signup: (user: Omit<User, 'isAdmin'>) => Promise<User>;
  login: (credentials: Omit<User, 'isAdmin'>) => Promise<User>;
  logout: () => void;
  forgotPassword: (email: string) => Promise<string>;
  resetPassword: (email: string, code: string, newPassword: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const ADMIN_EMAIL = 'admin@example.com';
const ADMIN_PASSWORD = 'adminpassword';

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [users, setUsers] = useLocalStorage<User[]>('ai-duo-users', []);
  const [session, setSession] = useLocalStorage<User | null>('ai-duo-session', null);
  const [recoveryTokens, setRecoveryTokens] = useLocalStorage<RecoveryToken[]>('ai-duo-recovery-tokens', []);
  const [currentUser, setCurrentUser] = useState<User | null>(session);

  const signup = useCallback(async (newUser: Omit<User, 'isAdmin'>): Promise<User> => {
    return new Promise((resolve, reject) => {
      setTimeout(() => { // Simulate async operation
        if (newUser.email === ADMIN_EMAIL) {
          reject(new Error('This email address is reserved.'));
          return;
        }
        if (users.some(u => u.email === newUser.email)) {
          reject(new Error('An account with this email already exists.'));
          return;
        }
        const userToSave: User = { ...newUser, isAdmin: false };
        const updatedUsers = [...users, userToSave];
        setUsers(updatedUsers);
        setSession(userToSave);
        setCurrentUser(userToSave);
        resolve(userToSave);
      }, 500);
    });
  }, [users, setUsers, setSession]);

  const login = useCallback(async (credentials: Omit<User, 'isAdmin'>): Promise<User> => {
     return new Promise((resolve, reject) => {
      setTimeout(() => { // Simulate async operation
        // Handle Admin Login
        if (credentials.email === ADMIN_EMAIL && credentials.password === ADMIN_PASSWORD) {
          const adminUser: User = {
            email: ADMIN_EMAIL,
            password: ADMIN_PASSWORD,
            isAdmin: true,
          };
          setSession(adminUser);
          setCurrentUser(adminUser);
          resolve(adminUser);
          return;
        }
        
        // Handle Regular User Login
        const user = users.find(u => u.email === credentials.email);
        if (user && user.password === credentials.password) {
          setSession(user);
          setCurrentUser(user);
          resolve(user);
        } else {
          reject(new Error('Invalid email or password.'));
        }
      }, 500);
    });
  }, [users, setSession]);

  const logout = useCallback(() => {
    setSession(null);
    setCurrentUser(null);
  }, [setSession]);

  const forgotPassword = useCallback(async (email: string): Promise<string> => {
    return new Promise((resolve, reject) => {
      setTimeout(() => {
        if (email === ADMIN_EMAIL) {
          reject(new Error("Password for this account cannot be reset through this form."));
          return;
        }
        const userExists = users.some(u => u.email === email);
        if (!userExists) {
          reject(new Error("No account found with that email address."));
          return;
        }

        const code = Math.floor(100000 + Math.random() * 900000).toString();
        const expiry = Date.now() + 10 * 60 * 1000; // 10 minutes expiry
        
        const newTokens = recoveryTokens.filter(t => t.email !== email);
        newTokens.push({ email, code, expiry });
        setRecoveryTokens(newTokens);
        
        resolve(code);
      }, 500);
    });
  }, [users, recoveryTokens, setRecoveryTokens]);

  const resetPassword = useCallback(async (email: string, code: string, newPassword: string): Promise<void> => {
    return new Promise((resolve, reject) => {
      setTimeout(() => {
        const token = recoveryTokens.find(t => t.email === email && t.code === code);

        if (!token) {
          reject(new Error("Invalid recovery code."));
          return;
        }

        if (token.expiry < Date.now()) {
          setRecoveryTokens(recoveryTokens.filter(t => t.email !== email));
          reject(new Error("Recovery code has expired. Please try again."));
          return;
        }
        
        const userIndex = users.findIndex(u => u.email === email);
        if (userIndex === -1) {
          reject(new Error("An unexpected error occurred. User not found."));
          return;
        }

        const updatedUsers = [...users];
        updatedUsers[userIndex] = { ...updatedUsers[userIndex], password: newPassword };
        setUsers(updatedUsers);

        setRecoveryTokens(recoveryTokens.filter(t => t.email !== email));

        resolve();
      }, 500);
    });
  }, [users, recoveryTokens, setUsers, setRecoveryTokens]);

  const auth = useMemo(() => ({
    currentUser,
    signup,
    login,
    logout,
    forgotPassword,
    resetPassword,
  }), [currentUser, signup, login, logout, forgotPassword, resetPassword]);

  return (
    <AuthContext.Provider value={auth}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};