'use client';

import React, { createContext, useState, ReactNode, useEffect } from 'react';

export interface User {
    id: string;
    name: string;
    email: string;
    role: 'admin' | 'user';
}

interface LoginCredentials {
    email: string;
    password: string;
}

interface RegisterCredentials {
    name: string;
    email: string;
    password: string;
    confirmPassword?: string;
}

interface AuthContextType {
    user: User | null;
    token: string | null;
    login: (credentials: LoginCredentials) => Promise<void>;
    register: (credentials: RegisterCredentials) => Promise<void>;
    logout: () => void;
    isLoading: boolean;
    error: string | null;
    isAuthenticated: boolean;
    isAdmin: boolean;
}

export const AuthContext = createContext<AuthContextType | undefined>(undefined);

interface AuthProviderProps {
    children: ReactNode;
}

export function AuthProvider({ children }: AuthProviderProps) {
    const [user, setUser] = useState<User | null>(null);
    const [token, setToken] = useState<string | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const login = async (credentials: LoginCredentials): Promise<void> => {
        setIsLoading(true);
        setError(null);

        try {
            const response = await fetch('/api/auth/login', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(credentials),
            });

            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.error || 'Login failed');
            }

            const data = await response.json();
            
            if (data.success) {
                setUser(data.data);
                setToken(data.token);
                localStorage.setItem('authToken', data.token);
                localStorage.setItem('user', JSON.stringify(data.data));
            } else {
                throw new Error(data.error || 'Login failed');
            }

        } catch (err) {
            const errorMessage = err instanceof Error ? err.message : 'Login failed';
            setError(errorMessage);
            throw err;
        } finally {
            setIsLoading(false);
        }
    };

    const register = async (credentials: RegisterCredentials): Promise<void> => {
        setIsLoading(true);
        setError(null);

        try {
            if (credentials.confirmPassword && credentials.password !== credentials.confirmPassword) {
                throw new Error('Passwords do not match');
            }

            const response = await fetch('/api/auth/register', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    name: credentials.name,
                    email: credentials.email,
                    password: credentials.password,
                }),
            });

            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.error || 'Registration failed');
            }

            const data = await response.json();
            
            if (data.success) {
                // Auto-login after registration
                setUser(data.data);
                localStorage.setItem('user', JSON.stringify(data.data));
            } else {
                throw new Error(data.error || 'Registration failed');
            }

        } catch (err) {
            const errorMessage = err instanceof Error ? err.message : 'Registration failed';
            setError(errorMessage);
            throw err;
        } finally {
            setIsLoading(false);
        }
    };

    const logout = () => {
        setUser(null);
        setToken(null);
        setError(null);
        localStorage.removeItem('authToken');
        localStorage.removeItem('user');
    };

    // Check for existing auth on app load
    useEffect(() => {
        const checkAuthStatus = async () => {
            try {
                if (typeof window === 'undefined') {
                    setIsLoading(false);
                    return;
                }

                const token = localStorage.getItem('authToken');
                const userData = localStorage.getItem('user');

                if (token && userData) {
                    const user = JSON.parse(userData);
                    setUser(user);
                    setToken(token);
                }
            } catch (err) {
                console.error('Auth check failed:', err);
                localStorage.removeItem('authToken');
                localStorage.removeItem('user');
            } finally {
                setIsLoading(false);
            }
        };

        checkAuthStatus();
    }, []);

    const value: AuthContextType = {
        user,
        token,
        login,
        register,
        logout,
        isLoading,
        error,
        isAuthenticated: !!user,
        isAdmin: user?.role === 'admin' || false,
    };

    return (
        <AuthContext.Provider value={value}>
            {children}
        </AuthContext.Provider>
    );
}

export default AuthProvider;