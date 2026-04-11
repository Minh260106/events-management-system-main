'use client';

import { useAuth } from './lib/auth/useAuth';
import { useState, useEffect, useCallback } from 'react';

interface ReportNotification {
    id: string;
    name: string;
    issueType: string;
    createdAt: string;
}

const issueTypeLabels: { [key: string]: string } = {
    'booking': 'Vấn đề đặt vé',
    'payment': 'Vấn đề thanh toán',
    'event': 'Thông tin sự kiện sai',
    'account': 'Vấn đề tài khoản',
    'technical': 'Lỗi kỹ thuật',
    'other': 'Khác'
};

export default function Navigation() {
    const { user, isLoading, logout, isAdmin, token } = useAuth();
    const [pendingCount, setPendingCount] = useState(0);
    const [recentReports, setRecentReports] = useState<ReportNotification[]>([]);
    const [showNotifications, setShowNotifications] = useState(false);

    const fetchNotifications = useCallback(async () => {
        if (!isAdmin || !token) return;
        
        try {
            const response = await fetch('/api/admin/notifications', {
                headers: {
                    'Authorization': `Bearer ${token}`,
                },
            });
            const data = await response.json();
            if (data.success) {
                setPendingCount(data.data.pendingCount);
                setRecentReports(data.data.recentReports);
            }
        } catch (error) {
            console.error('Error fetching notifications:', error);
        }
    }, [isAdmin, token]);

    useEffect(() => {
        fetchNotifications();
        // Refresh every 30 seconds
        const interval = setInterval(fetchNotifications, 30000);
        return () => clearInterval(interval);
    }, [fetchNotifications]);

    const handleLogout = () => {
        logout();
        window.location.href = '/';
    };

    const formatTimeAgo = (dateString: string) => {
        const date = new Date(dateString);
        const now = new Date();
        const diffMs = now.getTime() - date.getTime();
        const diffMins = Math.floor(diffMs / 60000);
        const diffHours = Math.floor(diffMs / 3600000);
        const diffDays = Math.floor(diffMs / 86400000);
        
        if (diffMins < 1) return 'Vừa xong';
        if (diffMins < 60) return `${diffMins} phút trước`;
        if (diffHours < 24) return `${diffHours} giờ trước`;
        return `${diffDays} ngày trước`;
    };

    if (isLoading) {
        return (
            <nav className="navbar navbar-expand-lg navbar-light bg-white sticky-top shadow-sm">
                <div className="container">
                    <span className="navbar-brand text-muted">
                        <span className="spinner-border spinner-border-sm me-2" role="status"></span>
                        Đang tải...
                    </span>
                </div>
            </nav>
        );
    }

    return (
        <nav className="navbar navbar-expand-lg navbar-light bg-white sticky-top shadow-sm">
            <div className="container">
                <a className="navbar-brand d-flex align-items-center gap-2" href="/">
                    <div className="d-flex align-items-center justify-content-center rounded-3 bg-primary text-white" 
                         style={{ width: '36px', height: '36px' }}>
                        <span>🎫</span>
                    </div>
                    <span className="fw-bold text-primary">C-Event</span>
                </a>

                <button className="navbar-toggler" type="button" data-bs-toggle="collapse" data-bs-target="#navbarNav">
                    <span className="navbar-toggler-icon"></span>
                </button>

                <div className="collapse navbar-collapse" id="navbarNav">
                    <ul className="navbar-nav me-auto mb-2 mb-lg-0">
                        <li className="nav-item">
                            <a className="nav-link fw-medium" href="/">Sự Kiện</a>
                        </li>
                        {isAdmin && (
                            <li className="nav-item">
                                <a className="nav-link fw-medium" href="/admin">
                                    <span className="badge bg-warning text-dark me-1">Admin</span>
                                    Quản Lý
                                </a>
                            </li>
                        )}
                    </ul>

                    <div className="d-flex align-items-center gap-3">
                        {/* Admin Notification Bell */}
                        {isAdmin && (
                            <div className="position-relative">
                                <button
                                    className="btn btn-link text-dark position-relative p-2"
                                    onClick={() => setShowNotifications(!showNotifications)}
                                    style={{ fontSize: '20px' }}
                                >
                                    🔔
                                    {pendingCount > 0 && (
                                        <span 
                                            className="position-absolute top-0 start-100 translate-middle badge rounded-pill bg-danger"
                                            style={{ fontSize: '10px' }}
                                        >
                                            {pendingCount > 99 ? '99+' : pendingCount}
                                        </span>
                                    )}
                                </button>

                                {/* Notification Dropdown */}
                                {showNotifications && (
                                    <>
                                        <div 
                                            className="position-fixed top-0 start-0 w-100 h-100" 
                                            style={{ zIndex: 1000 }}
                                            onClick={() => setShowNotifications(false)}
                                        />
                                        <div 
                                            className="position-absolute end-0 mt-2 bg-white rounded shadow-lg border"
                                            style={{ width: '350px', zIndex: 1001 }}
                                        >
                                            <div className="p-3 border-bottom bg-light rounded-top">
                                                <div className="d-flex justify-content-between align-items-center">
                                                    <h6 className="mb-0 fw-bold">
                                                        🔔 Thông báo
                                                    </h6>
                                                    {pendingCount > 0 && (
                                                        <span className="badge bg-danger">
                                                            {pendingCount} mới
                                                        </span>
                                                    )}
                                                </div>
                                            </div>
                                            
                                            <div style={{ maxHeight: '300px', overflowY: 'auto' }}>
                                                {recentReports.length === 0 ? (
                                                    <div className="p-4 text-center text-muted">
                                                        <span style={{ fontSize: '32px' }}>✅</span>
                                                        <p className="mb-0 mt-2">Không có báo cáo mới</p>
                                                    </div>
                                                ) : (
                                                    recentReports.map((report) => (
                                                        <a
                                                            key={report.id}
                                                            href="/admin/reports"
                                                            className="d-block p-3 border-bottom text-decoration-none text-dark hover-bg-light"
                                                            style={{ transition: 'background 0.2s' }}
                                                            onMouseEnter={(e) => e.currentTarget.style.background = '#f8f9fa'}
                                                            onMouseLeave={(e) => e.currentTarget.style.background = 'white'}
                                                        >
                                                            <div className="d-flex gap-3">
                                                                <div 
                                                                    className="d-flex align-items-center justify-content-center bg-danger text-white rounded-circle flex-shrink-0"
                                                                    style={{ width: '40px', height: '40px' }}
                                                                >
                                                                    ⚠️
                                                                </div>
                                                                <div className="flex-grow-1 min-width-0">
                                                                    <div className="fw-semibold text-truncate">
                                                                        {report.name}
                                                                    </div>
                                                                    <div className="small text-muted">
                                                                        {issueTypeLabels[report.issueType] || report.issueType}
                                                                    </div>
                                                                    <div className="small text-primary">
                                                                        {formatTimeAgo(report.createdAt)}
                                                                    </div>
                                                                </div>
                                                            </div>
                                                        </a>
                                                    ))
                                                )}
                                            </div>
                                            
                                            <a 
                                                href="/admin/reports" 
                                                className="d-block p-3 text-center text-primary fw-medium border-top text-decoration-none"
                                                style={{ background: '#f8f9fa' }}
                                            >
                                                Xem tất cả báo cáo →
                                            </a>
                                        </div>
                                    </>
                                )}
                            </div>
                        )}

                        {user ? (
                            <div className="dropdown">
                                <button 
                                    className="btn btn-outline-primary dropdown-toggle d-flex align-items-center gap-2" 
                                    type="button" 
                                    data-bs-toggle="dropdown" 
                                    aria-expanded="false"
                                >
                                    <div className="d-flex align-items-center justify-content-center rounded-circle bg-primary text-white"
                                         style={{ width: '32px', height: '32px', fontSize: '14px' }}>
                                        {user.name.charAt(0).toUpperCase()}
                                    </div>
                                    <div className="text-start d-none d-md-block">
                                        <div className="fw-semibold small">{user.name}</div>
                                        <div className="text-muted small" style={{ fontSize: '11px' }}>
                                            {user.role === 'admin' ? '👑 Quản trị viên' : '👤 Người dùng'}
                                        </div>
                                    </div>
                                </button>
                                <ul className="dropdown-menu dropdown-menu-end shadow">
                                    <li>
                                        <div className="dropdown-item-text">
                                            <div className="fw-semibold">{user.name}</div>
                                            <div className="text-muted small">{user.email}</div>
                                            <span className={`badge mt-1 ${user.role === 'admin' ? 'bg-warning text-dark' : 'bg-secondary'}`}>
                                                {user.role === 'admin' ? 'Admin' : 'User'}
                                            </span>
                                        </div>
                                    </li>
                                    <li><hr className="dropdown-divider" /></li>
                                    {isAdmin && (
                                        <>
                                            <li>
                                                <a className="dropdown-item" href="/admin">
                                                    📊 Bảng điều khiển
                                                </a>
                                            </li>
                                            <li>
                                                <a className="dropdown-item d-flex justify-content-between align-items-center" href="/admin/reports">
                                                    <span>📋 Báo cáo người dùng</span>
                                                    {pendingCount > 0 && (
                                                        <span className="badge bg-danger">{pendingCount}</span>
                                                    )}
                                                </a>
                                            </li>
                                        </>
                                    )}
                                    <li>
                                        <a className="dropdown-item" href="/my-events">
                                            🎫 Sự kiện của tôi
                                        </a>
                                    </li>
                                    <li><hr className="dropdown-divider" /></li>
                                    <li>
                                        <button 
                                            className="dropdown-item text-danger" 
                                            onClick={handleLogout}
                                        >
                                            🚪 Đăng xuất
                                        </button>
                                    </li>
                                </ul>
                            </div>
                        ) : (
                            <div className="d-flex gap-2">
                                <a href="/login" className="btn btn-outline-primary">
                                    Đăng nhập
                                </a>
                                <a href="/register" className="btn btn-primary">
                                    Đăng ký
                                </a>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </nav>
    );
}