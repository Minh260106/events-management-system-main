'use client'
import React from 'react';
import { useState } from 'react'
import { useAuth } from '../lib/auth/useAuth'

export default function LoginForm() {
    const [formData, setFormData] = useState({
        email: '',
        password: ''
    })
    const [loading, setLoading] = useState(false)
    const [message, setMessage] = useState('')
    const [messageType, setMessageType] = useState<'success' | 'error'>('error')

    const { login } = useAuth()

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

        try {
            await login({
                email: formData.email,
                password: formData.password
            })
            setMessage('Đăng nhập thành công!')
            setMessageType('success')
            setTimeout(() => {
                window.location.href = '/'
            }, 1000)
        } catch (error: any) {
            setMessage(error.message || 'Đăng nhập thất bại')
            setMessageType('error')
        } finally {
            setLoading(false)
        }
    }

    return (
        <div className="min-vh-100 d-flex align-items-center justify-content-center" style={{ background: 'linear-gradient(135deg, #f5f7fa 0%, #c3cfe2 100%)', padding: '1rem' }}>
            <div className="container" style={{ maxWidth: '450px' }}>
                <div className="card shadow-lg border-0" style={{ borderRadius: '12px', overflow: 'hidden' }}>
                    <div className="card-body p-5">
                        <div className="text-center mb-4">
                            <h1 className="display-5 mb-2" style={{ fontSize: '2.5rem', color: '#667eea' }}>🎉</h1>
                            <h2 className="h3 fw-bold text-dark mb-1">Đăng Nhập</h2>
                            <p className="text-muted">Quản lý sự kiện của bạn</p>
                        </div>

                        <form onSubmit={handleSubmit}>
                            <div className="mb-3">
                                <label className="form-label fw-medium text-dark">
                                    📧 Email
                                </label>
                                <input
                                    type="email"
                                    name="email"
                                    value={formData.email}
                                    onChange={handleChange}
                                    required
                                    className="form-control form-control-lg"
                                    style={{ borderRadius: '8px', border: '2px solid #e0e0e0', fontSize: '1rem' }}
                                    placeholder="Nhập email của bạn"
                                    onFocus={(e) => {
                                        (e.target as HTMLInputElement).style.borderColor = '#667eea';
                                        (e.target as HTMLInputElement).style.boxShadow = '0 0 0 0.2rem rgba(102, 126, 234, 0.25)';
                                    }}
                                    onBlur={(e) => {
                                        (e.target as HTMLInputElement).style.borderColor = '#e0e0e0';
                                        (e.target as HTMLInputElement).style.boxShadow = 'none';
                                    }}
                                />
                            </div>

                            <div className="mb-4">
                                <label className="form-label fw-medium text-dark">
                                    🔐 Mật khẩu
                                </label>
                                <input
                                    type="password"
                                    name="password"
                                    value={formData.password}
                                    onChange={handleChange}
                                    required
                                    className="form-control form-control-lg"
                                    style={{ borderRadius: '8px', border: '2px solid #e0e0e0', fontSize: '1rem' }}
                                    placeholder="Nhập mật khẩu của bạn"
                                    onFocus={(e) => {
                                        (e.target as HTMLInputElement).style.borderColor = '#667eea';
                                        (e.target as HTMLInputElement).style.boxShadow = '0 0 0 0.2rem rgba(102, 126, 234, 0.25)';
                                    }}
                                    onBlur={(e) => {
                                        (e.target as HTMLInputElement).style.borderColor = '#e0e0e0';
                                        (e.target as HTMLInputElement).style.boxShadow = 'none';
                                    }}
                                />
                            </div>

                            <button
                                type="submit"
                                disabled={loading}
                                className="btn btn-lg w-100 d-flex align-items-center justify-content-center gap-2 fw-semibold"
                                style={{
                                    background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                                    color: 'white',
                                    borderRadius: '8px',
                                    border: 'none',
                                    padding: '12px',
                                    fontSize: '1.1rem',
                                    transition: 'transform 0.2s ease'
                                }}
                                onMouseEnter={(e) => {
                                    (e.currentTarget as HTMLButtonElement).style.transform = 'translateY(-2px)';
                                }}
                                onMouseLeave={(e) => {
                                    (e.currentTarget as HTMLButtonElement).style.transform = 'translateY(0)';
                                }}
                            >
                                {loading ? (
                                    <>
                                        <span className="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span>
                                        Đang xử lý...
                                    </>
                                ) : (
                                    '🚀 Đăng Nhập'
                                )}
                            </button>

                            {message && (
                                <div className={`alert mt-4 ${
                                    messageType === 'error' ? 'alert-danger' : 'alert-success'
                                }`} style={{ borderRadius: '8px', border: 'none', marginBottom: 0 }}>
                                    {message}
                                </div>
                            )}
                        </form>

                        <div className="text-center mt-4 pt-3 border-top">
                            <p className="text-muted mb-0">
                                Chưa có tài khoản? 
                                <a href="/register" className="ms-2 fw-semibold" style={{ color: '#667eea', textDecoration: 'none' }}>
                                    Đăng ký ngay
                                </a>
                            </p>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    )
}