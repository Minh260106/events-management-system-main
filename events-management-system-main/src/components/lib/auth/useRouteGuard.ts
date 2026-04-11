// components/lib/auth/useRouteGuard.ts
'use client';

import { useAuth } from './useAuth';

type UserRole = 'user' | 'admin';

export function useRouteGuard(requiredRole?: UserRole) {
    const { user, isLoading, isAuthenticated } = useAuth();

    let canAccess = false;
    
    if (!requiredRole) {
        // Không yêu cầu role cụ thể - ai cũng vào được
        canAccess = true;
    } else if (requiredRole === 'admin') {
        // Chỉ admin mới vào được routes yêu cầu admin
        canAccess = user?.role === 'admin';
    } else if (requiredRole === 'user') {
        // Cả user và admin đều vào được routes yêu cầu user
        canAccess = user?.role === 'user' || user?.role === 'admin';
    }

    return {
        canAccess,
        loading: isLoading,
        isAuthenticated,
        user,
        isAdmin: user?.role === 'admin'
    };
}

export default useRouteGuard;