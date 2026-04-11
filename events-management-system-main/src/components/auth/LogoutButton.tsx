'use client';
import { useState } from 'react';
import { useAuth } from '../lib/auth/useAuth';

interface LogoutButtonProps {
    variant?: 'default' | 'minimal' | 'icon';
    className?: string;
    showConfirmation?: boolean;
}

export default function LogoutButton({
                                         variant = 'default',
                                         className = '',
                                         showConfirmation = true
                                     }: LogoutButtonProps) {
    const { user, logout } = useAuth();
    const isAdmin = user?.role === 'admin'; // Keep this local calculation
    const [showModal, setShowModal] = useState(false);

    const handleLogout = () => {
        if (showConfirmation) {
            setShowModal(true);
        } else {
            performLogout();
        }
    };

    const performLogout = () => {
        logout();
        setShowModal(false);
        window.location.href = '/';
    };

    const cancelLogout = () => {
        setShowModal(false);
    };

    if (!user) {
        return null;
    }

    return (
        <>
            <div className={`d-flex align-items-center gap-3 ${className}`}>
                {/* User Info */}
                <div className="text-end d-none d-sm-block">
                    <div className="small fw-medium text-dark">
                        {user.name}
                    </div>
                    <div className="small text-secondary">
                        {user.email}
                    </div>
                </div>

                {/* Admin Badge */}
                {isAdmin && (
                    <span className="d-none d-sm-inline badge bg-danger-subtle text-danger border border-danger-subtle px-2 py-1">
                        ADMIN
                    </span>
                )}

                {/* Logout Button */}
                <button
                    onClick={handleLogout}
                    className={`btn ${variant === 'minimal' ? 'btn-link text-dark' : variant === 'icon' ? 'btn btn-sm' : 'btn-secondary'} d-flex align-items-center gap-2`}
                    style={{ padding: variant === 'icon' ? '0.5rem' : '0.5rem 0.75rem' }}
                    title="Logout"
                >
                    {variant !== 'icon' && 'Logout'}
                    <svg
                        width="16"
                        height="16"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                        style={{ marginLeft: variant !== 'icon' ? '0.5rem' : '0' }}
                    >
                        <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"
                        />
                    </svg>
                </button>
            </div>

            {/* Confirmation Modal */}
            {showModal && (
                <div className="modal d-block" style={{ backgroundColor: 'rgba(0, 0, 0, 0.5)' }}>
                    <div className="modal-dialog modal-dialog-centered">
                        <div className="modal-content">
                            <div className="modal-header border-0">
                                <h5 className="modal-title fw-semibold text-dark">
                                    Confirm Logout
                                </h5>
                                <button type="button" className="btn-close" onClick={cancelLogout}></button>
                            </div>
                            <div className="modal-body">
                                <p className="text-secondary mb-0">
                                    Are you sure you want to logout?
                                </p>
                            </div>
                            <div className="modal-footer border-0 gap-2">
                                <button
                                    type="button"
                                    onClick={cancelLogout}
                                    className="btn btn-secondary"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="button"
                                    onClick={performLogout}
                                    className="btn btn-danger"
                                >
                                    Logout
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </>
    );
}