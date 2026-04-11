import LoginForm from '@/components/auth/LoginForm'

export default function LoginPage() {
    return (
        <div className="min-vh-100 d-flex align-items-center justify-content-center py-5" 
             style={{ background: 'linear-gradient(135deg, #0d6efd 0%, #6610f2 100%)' }}>
            <div className="container">
                <div className="row justify-content-center">
                    <div className="col-12 col-sm-10 col-md-8 col-lg-5 col-xl-4">
                        <div className="card shadow-lg border-0" style={{ borderRadius: '1rem' }}>
                            <div className="card-body p-4 p-md-5">
                                <div className="text-center mb-4">
                                    <div className="d-inline-flex align-items-center justify-content-center rounded-3 bg-primary text-white mb-3"
                                         style={{ width: '64px', height: '64px', fontSize: '2rem' }}>
                                        🎫
                                    </div>
                                    <h2 className="fw-bold text-dark mb-2">Chào Mừng Trở Lại</h2>
                                    <p className="text-muted">Đăng nhập để quản lý sự kiện của bạn</p>
                                </div>
                                <LoginForm />
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    )
}