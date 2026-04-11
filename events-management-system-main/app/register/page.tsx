'use client'

import { useState } from 'react'
import { useAuth } from '@/components/lib/auth/useAuth'

export default function RegisterPage() {
    const [formData, setFormData] = useState({
        name: '',
        email: '',
        password: '',
        confirmPassword: ''
    })
    const [loading, setLoading] = useState(false)
    const [message, setMessage] = useState('')
    const [messageType, setMessageType] = useState<'success' | 'error'>('error')

    const { register } = useAuth()

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setFormData(prev => ({
            ...prev,
            [e.target.name]: e.target.value
        }))
    }

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        setLoading(true)
        setMessage('')

        // Validate
        if (formData.password !== formData.confirmPassword) {
            setMessage('Mật khẩu xác nhận không khớp')
            setMessageType('error')
            setLoading(false)
            return
        }

        if (formData.password.length < 6) {
            setMessage('Mật khẩu phải có ít nhất 6 ký tự')
            setMessageType('error')
            setLoading(false)
            return
        }

        try {
            await register({
                name: formData.name,
                email: formData.email,
                password: formData.password
            })
            setMessage('Đăng ký thành công! Đang chuyển đến trang đăng nhập...')
            setMessageType('success')
            
            // Redirect to login after 2 seconds
            setTimeout(() => {
                window.location.href = '/login'
            }, 2000)
        } catch (error: any) {
            setMessage(error.message || 'Đăng ký thất bại')
            setMessageType('error')
        } finally {
            setLoading(false)
        }
    }

    return (
        <div className="min-vh-100 d-flex align-items-center justify-content-center py-5" 
             style={{ background: 'linear-gradient(135deg, #198754 0%, #20c997 100%)' }}>
            <div className="container">
                <div className="row justify-content-center">
                    <div className="col-12 col-sm-10 col-md-8 col-lg-5 col-xl-4">
                        <div className="card shadow-lg border-0" style={{ borderRadius: '1rem' }}>
                            <div className="card-body p-4 p-md-5">
                                <div className="text-center mb-4">
                                    <div className="d-inline-flex align-items-center justify-content-center rounded-3 bg-success text-white mb-3"
                                         style={{ width: '64px', height: '64px', fontSize: '2rem' }}>
                                        📝
                                    </div>
                                    <h2 className="fw-bold text-dark mb-2">Đăng Ký Tài Khoản</h2>
                                    <p className="text-muted">Tạo tài khoản mới để quản lý sự kiện</p>
                                </div>

                                <form onSubmit={handleSubmit}>
                                    <div className="mb-3">
                                        <label className="form-label fw-medium text-secondary">
                                            Họ và Tên
                                        </label>
                                        <input
                                            type="text"
                                            name="name"
                                            value={formData.name}
                                            onChange={handleChange}
                                            required
                                            className="form-control form-control-lg"
                                            placeholder="Nhập họ và tên"
                                        />
                                    </div>

                                    <div className="mb-3">
                                        <label className="form-label fw-medium text-secondary">
                                            Email
                                        </label>
                                        <input
                                            type="email"
                                            name="email"
                                            value={formData.email}
                                            onChange={handleChange}
                                            required
                                            className="form-control form-control-lg"
                                            placeholder="Nhập địa chỉ email"
                                        />
                                    </div>

                                    <div className="mb-3">
                                        <label className="form-label fw-medium text-secondary">
                                            Mật khẩu
                                        </label>
                                        <input
                                            type="password"
                                            name="password"
                                            value={formData.password}
                                            onChange={handleChange}
                                            required
                                            minLength={6}
                                            className="form-control form-control-lg"
                                            placeholder="Nhập mật khẩu (tối thiểu 6 ký tự)"
                                        />
                                    </div>

                                    <div className="mb-4">
                                        <label className="form-label fw-medium text-secondary">
                                            Xác nhận mật khẩu
                                        </label>
                                        <input
                                            type="password"
                                            name="confirmPassword"
                                            value={formData.confirmPassword}
                                            onChange={handleChange}
                                            required
                                            className="form-control form-control-lg"
                                            placeholder="Nhập lại mật khẩu"
                                        />
                                    </div>

                                    <button
                                        type="submit"
                                        disabled={loading}
                                        className="btn btn-success btn-lg w-100 d-flex align-items-center justify-content-center gap-2"
                                    >
                                        {loading ? (
                                            <>
                                                <span className="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span>
                                                Đang xử lý...
                                            </>
                                        ) : (
                                            'Đăng Ký'
                                        )}
                                    </button>

                                    {message && (
                                        <div className={`alert mt-3 ${
                                            messageType === 'error' ? 'alert-danger' : 'alert-success'
                                        }`}>
                                            {message}
                                        </div>
                                    )}
                                </form>

                                <div className="mt-4 pt-4 border-top text-center">
                                    <p className="text-muted mb-2">Đã có tài khoản?</p>
                                    <a href="/login" className="btn btn-outline-success">
                                        Đăng nhập ngay
                                    </a>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    )
}
