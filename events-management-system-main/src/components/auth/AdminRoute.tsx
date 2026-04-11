'use client';
import { useRouteGuard } from '../lib/auth/useRouteGuard';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';

interface AdminRouteProps {
    children: React.ReactNode;
}

export default function AdminRoute({ children }: AdminRouteProps) {
    const { canAccess, loading, isAuthenticated, user } = useRouteGuard('admin');
    const router = useRouter();

    useEffect(() => {
        if (!loading) {
            if (!isAuthenticated) {
                router.push('/login?redirect=' + encodeURIComponent(window.location.pathname));
            } else if (!canAccess) {
                router.push('/unauthorized');
            }
        }
    }, [canAccess, isAuthenticated, loading, router]);

    if (loading) {
        return (
            <div className="d-flex flex-column align-items-center justify-content-center" style={{ minHeight: '60vh' }}>
                <div className="spinner-border text-primary mb-3" role="status">
                    <span className="visually-hidden">Loading...</span>
                </div>
                <p className="text-muted">Đang kiểm tra quyền truy cập...</p>
            </div>
        );
    }

    if (!canAccess) {
        return null;
    }

    return <>{children}</>;
}