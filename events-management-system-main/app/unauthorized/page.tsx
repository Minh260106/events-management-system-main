'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/components/lib/auth/useAuth'

export default function UnauthorizedPage() {
    const router = useRouter()
    const { user, isAuthenticated } = useAuth()

    useEffect(() => {
        // Nếu chưa đăng nhập, chuyển đến trang login
        if (!isAuthenticated) {
            router.push('/login')
        }
    }, [isAuthenticated, router])

    return (
        <div className="min-vh-100 d-flex align-items-center justify-content-center py-5"
             style={{ background: 'linear-gradient(135deg, #dc3545 0%, #fd7e14 100%)' }}>
            <div className="container">
                <div className="row justify-content-center">
                    <div className="col-12 col-md-8 col-lg-6">
                        <div className="card shadow-lg border-0 text-center" style={{ borderRadius: '1rem' }}>
                            <div className="card-body p-5">
                                <div className="d-inline-flex align-items-center justify-content-center rounded-circle bg-danger text-white mb-4"
                                     style={{ width: '80px', height: '80px', fontSize: '2.5rem' }}>
                                    🚫
                                </div>
                                
                                <h1 className="h2 fw-bold text-danger mb-3">
                                    Truy Cập Bị Từ Chối
                                </h1>
                                
                                <p className="text-muted mb-4 fs-5">
                                    Bạn không có quyền truy cập trang này.
                                </p>

                                {user && (
                                    <div className="alert alert-warning mb-4">
                                        <p className="mb-1">
                                            <strong>Tài khoản:</strong> {user.email}
                                        </p>
                                        <p className="mb-0">
                                            <strong>Vai trò:</strong> {' '}
                                            <span className={`badge ${user.role === 'admin' ? 'bg-warning text-dark' : 'bg-secondary'}`}>
                                                {user.role === 'admin' ? '👑 Admin' : '👤 User'}
                                            </span>
                                        </p>
                                    </div>
                                )}

                                <div className="alert alert-info mb-4">
                                    <h6 className="alert-heading fw-semibold">📋 Yêu cầu quyền Admin</h6>
                                    <p className="mb-0 small">
                                        Trang này chỉ dành cho quản trị viên. Vui lòng liên hệ admin nếu bạn cần quyền truy cập.
                                    </p>
                                </div>

                                <div className="d-flex gap-3 justify-content-center">
                                    <a href="/" className="btn btn-primary btn-lg">
                                        🏠 Về Trang Chủ
                                    </a>
                                    <button 
                                        onClick={() => router.back()} 
                                        className="btn btn-outline-secondary btn-lg"
                                    >
                                        ← Quay Lại
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    )
}
