'use client';
import { useRouteGuard } from '../lib/auth/useRouteGuard';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';

interface ProtectedRouteProps {
    children: React.ReactNode;
    requiredRole?: 'user' | 'admin';
    fallback?: React.ReactNode;
    showLoading?: boolean;
}

export default function ProtectedRoute({
                                           children,
                                           requiredRole = 'user',
                                           fallback,
                                           showLoading = true
                                       }: ProtectedRouteProps) {
    const { canAccess, loading, isAuthenticated } = useRouteGuard(requiredRole);
    const router = useRouter();

    useEffect(() => {
        if (!loading && !isAuthenticated) {
            const redirectUrl = window.location.pathname + window.location.search;
            router.push(`/login?redirect=${encodeURIComponent(redirectUrl)}`);
        }
    }, [isAuthenticated, loading, router]);

    if (loading && showLoading) {
        return (
                <div className="loading-container" style={{ minHeight: '40vh' }}>
                <div className="spinner-border text-primary mb-3" role="status">
                    <span className="visually-hidden">Loading...</span>
                </div>
                    <p className="loading-text">Đang xác thực...</p>
            </div>
        );
    }

    if (!canAccess) {
        return fallback ? <>{fallback}</> : null;
    }

    return <>{children}</>;
}