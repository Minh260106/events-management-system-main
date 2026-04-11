'use client';

import React, { createContext, useState, ReactNode, useEffect, useCallback } from 'react';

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

    // Calculate derived states
    const isAuthenticated = !!user;
    const isAdmin = user?.role === 'admin';

    // Login function - calls actual API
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

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.error || 'Đăng nhập thất bại');
            }

            const userData: User = {
                id: data.data.id,
                name: data.data.name,
                email: data.data.email,
                role: data.data.role,
            };

            setUser(userData);
            setToken(data.token);
            localStorage.setItem('authToken', data.token);
            localStorage.setItem('user', JSON.stringify(userData));

        } catch (err) {
            const errorMessage = err instanceof Error ? err.message : 'Đăng nhập thất bại';
            setError(errorMessage);
            throw err;
        } finally {
            setIsLoading(false);
        }
    };

    // Register function - calls actual API
    const register = async (credentials: RegisterCredentials): Promise<void> => {
        setIsLoading(true);
        setError(null);

        try {
            if (credentials.confirmPassword && credentials.password !== credentials.confirmPassword) {
                throw new Error('Mật khẩu xác nhận không khớp');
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

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.error || 'Đăng ký thất bại');
            }

            // Registration successful - don't auto-login, let user login manually

        } catch (err) {
            const errorMessage = err instanceof Error ? err.message : 'Đăng ký thất bại';
            setError(errorMessage);
            throw err;
        } finally {
            setIsLoading(false);
        }
    };

    // Logout function
    const logout = useCallback(() => {
        setUser(null);
        setToken(null);
        setError(null);
        localStorage.removeItem('authToken');
        localStorage.removeItem('user');
        // Optionally call logout API
        fetch('/api/auth/logout', { method: 'POST' }).catch(() => {});
    }, []);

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
                    // Verify token with server
                    const response = await fetch('/api/auth/me', {
                        headers: {
                            'Authorization': `Bearer ${token}`,
                        },
                    });

                    if (response.ok) {
                        const data = await response.json();
                        if (data.success) {
                            setUser(data.data);
                            setToken(token);
                            localStorage.setItem('user', JSON.stringify(data.data));
                        } else {
                            // Token invalid, clear storage
                            localStorage.removeItem('authToken');
                            localStorage.removeItem('user');
                        }
                    } else {
                        // For now, trust localStorage if API fails
                        const user = JSON.parse(userData);
                        setUser(user);
                        setToken(token);
                    }
                }
            } catch (err) {
                console.error('Auth check failed:', err);
                // Keep user logged in from localStorage
                const userData = localStorage.getItem('user');
                const storedToken = localStorage.getItem('authToken');
                if (userData) {
                    try {
                        setUser(JSON.parse(userData));
                        setToken(storedToken);
                    } catch {
                        localStorage.removeItem('authToken');
                        localStorage.removeItem('user');
                    }
                }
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
        isAuthenticated,
        isAdmin,
    };

    return (
        <AuthContext.Provider value={value}>
            {children}
        </AuthContext.Provider>
    );
}

export default AuthProvider;