'use client'
import { useEffect, useState, useCallback } from 'react'
import { useAuth } from '@/components/lib/auth/useAuth'
import ProtectedRoute from '@/components/auth/ProtectedRoute'

interface Registration {
    id: string
    eventId: string
    eventName: string
    eventDate: string
    eventLocation: string
    eventCategory: string
    eventStatus: string
    ticketType: 'VIP' | 'Regular'
    quantity: number
    seats: Array<{ id: string; row: string; number: number }>
    totalAmount: number
    ticketCodes: string[]
    status: 'confirmed' | 'cancelled' | 'pending'
    registeredAt: string
    cancelledAt?: string
}

function MyEventsContent() {
    const { user, token } = useAuth()
    const [registrations, setRegistrations] = useState<Registration[]>([])
    const [loading, setLoading] = useState(true)
    const [cancellingId, setCancellingId] = useState<string | null>(null)

    const fetchRegistrations = useCallback(async () => {
        if (!token) return
        
        setLoading(true)
        try {
            const response = await fetch('/api/registrations', {
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            })
            
            const data = await response.json()
            
            if (data.success) {
                setRegistrations(data.data)
            }
        } catch (error) {
            console.error('Error fetching registrations:', error)
        } finally {
            setLoading(false)
        }
    }, [token])

    useEffect(() => {
        if (user && token) {
            fetchRegistrations()
        }
    }, [user, token, fetchRegistrations])

    const handleCancelRegistration = async (registrationId: string) => {
        if (!confirm('Bạn có chắc muốn hủy đăng ký này? Hành động này không thể hoàn tác.')) return

        setCancellingId(registrationId)
        
        try {
            const response = await fetch(`/api/registrations/${registrationId}`, {
                method: 'DELETE',
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            })
            
            const data = await response.json()
            
            if (data.success) {
                // Remove from list immediately for instant UI feedback
                setRegistrations(prev => prev.filter(reg => reg.id !== registrationId))
                alert('Hủy đăng ký thành công! 🎉')
                
                // Refresh the entire list after a short delay to ensure consistency
                setTimeout(() => {
                    fetchRegistrations()
                }, 500)
            } else {
                alert(data.error || 'Có lỗi xảy ra khi hủy đăng ký')
                console.error('Cancel error:', data)
            }
        } catch (error) {
            console.error('Error cancelling registration:', error)
            alert(`Có lỗi xảy ra khi hủy đăng ký: ${error}`)
        } finally {
            setCancellingId(null)
        }
    }

    if (loading) {
        return (
            <div className="d-flex flex-column align-items-center justify-content-center" style={{ minHeight: '60vh' }}>
                <div className="spinner-border text-primary mb-3" role="status">
                    <span className="visually-hidden">Loading...</span>
                </div>
                <p className="text-muted">Đang tải đăng ký của bạn...</p>
            </div>
        )
    }

    const confirmedRegistrations = registrations.filter(r => r.status === 'confirmed')
    const cancelledRegistrations = registrations.filter(r => r.status === 'cancelled')

    return (
        <div className="container py-4">
            {/* Header */}
            <div className="mb-4">
                <h1 className="display-5 fw-bold text-dark mb-1">🎫 Sự Kiện Của Tôi</h1>
                <p className="text-muted mb-0">
                    Xin chào, <strong>{user?.name}</strong>! Đây là danh sách các sự kiện bạn đã đăng ký.
                </p>
            </div>

            {/* Stats */}
            <div className="row g-3 mb-4">
                <div className="col-md-4">
                    <div className="card bg-primary text-white">
                        <div className="card-body text-center">
                            <h3 className="mb-0">{registrations.length}</h3>
                            <small>Tổng số đăng ký</small>
                        </div>
                    </div>
                </div>
                <div className="col-md-4">
                    <div className="card bg-success text-white">
                        <div className="card-body text-center">
                            <h3 className="mb-0">{confirmedRegistrations.length}</h3>
                            <small>Đăng ký hiệu lực</small>
                        </div>
                    </div>
                </div>
                <div className="col-md-4">
                    <div className="card bg-danger text-white">
                        <div className="card-body text-center">
                            <h3 className="mb-0">{cancelledRegistrations.length}</h3>
                            <small>Đã hủy</small>
                        </div>
                    </div>
                </div>
            </div>

            {/* Confirmed Registrations */}
            <div className="mb-4">
                <h4 className="fw-bold mb-3">✅ Đăng Ký Còn Hiệu Lực</h4>
                {confirmedRegistrations.length === 0 ? (
                    <div className="card text-center py-4">
                        <div className="card-body">
                            <div className="mb-3">
                                <span style={{ fontSize: '3rem' }}>📭</span>
                            </div>
                            <p className="text-muted mb-0">Bạn chưa đăng ký sự kiện nào.</p>
                            <a href="/" className="btn btn-primary mt-3">Khám phá sự kiện</a>
                        </div>
                    </div>
                ) : (
                    <div className="row g-3">
                        {confirmedRegistrations.map(reg => {
                            const eventDate = new Date(reg.eventDate)
                            const isExpired = eventDate < new Date()
                            
                            return (
                                <div key={reg.id} className="col-md-6 col-xl-4">
                                    <div className={`card h-100 ${isExpired ? 'border-secondary' : 'border-success'}`}>
                                        <div className={`card-header ${isExpired ? 'bg-secondary' : 'bg-success'} text-white d-flex justify-content-between align-items-center`}>
                                            <span className={`badge ${reg.ticketType === 'VIP' ? 'bg-warning text-dark' : 'bg-light text-success'}`}>
                                                {reg.ticketType === 'VIP' ? '👑 VIP' : '🎫 Thường'}
                                            </span>
                                            <small>{reg.quantity} vé</small>
                                        </div>
                                        <div className="card-body">
                                            <h5 className="card-title fw-bold">{reg.eventName}</h5>
                                            {isExpired && (
                                                <span className="badge bg-secondary mb-2">Sự kiện đã diễn ra</span>
                                            )}
                                            <ul className="list-unstyled mb-3">
                                                <li className="mb-1">
                                                    <span className="text-muted">📅</span>{' '}
                                                    {eventDate.toLocaleDateString('vi-VN')}
                                                </li>
                                                <li className="mb-1">
                                                    <span className="text-muted">📍</span>{' '}
                                                    {reg.eventLocation}
                                                </li>
                                                {reg.seats && reg.seats.length > 0 && (
                                                    <li className="mb-1">
                                                        <span className="text-muted">💺</span>{' '}
                                                        Ghế: <strong>{reg.seats.map(s => s.id).join(', ')}</strong>
                                                    </li>
                                                )}
                                                <li className="mb-1">
                                                    <span className="text-muted">💰</span>{' '}
                                                    Tổng: <strong>${reg.totalAmount?.toFixed(2) || '0.00'}</strong>
                                                </li>
                                                <li>
                                                    <span className="text-muted">🎟️</span>{' '}
                                                    Mã: <code className="small">{reg.ticketCodes?.slice(0, 2).join(', ')}{reg.ticketCodes?.length > 2 ? '...' : ''}</code>
                                                </li>
                                            </ul>
                                            <small className="text-muted">
                                                Đăng ký: {new Date(reg.registeredAt).toLocaleString('vi-VN')}
                                            </small>
                                        </div>
                                        <div className="card-footer bg-transparent">
                                            {isExpired ? (
                                                <span className="badge bg-secondary w-100 py-2">Đã diễn ra</span>
                                            ) : (
                                                <button
                                                    onClick={() => handleCancelRegistration(reg.id)}
                                                    disabled={cancellingId === reg.id}
                                                    className="btn btn-outline-danger btn-sm w-100"
                                                >
                                                    {cancellingId === reg.id ? (
                                                        <>
                                                            <span className="spinner-border spinner-border-sm me-1"></span>
                                                            Đang hủy...
                                                        </>
                                                    ) : (
                                                        '❌ Hủy Đăng Ký'
                                                    )}
                                                </button>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            )
                        })}
                    </div>
                )}
            </div>

            {/* Cancelled Registrations */}
            {cancelledRegistrations.length > 0 && (
                <div>
                    <h4 className="fw-bold mb-3 text-muted">🚫 Đăng Ký Đã Hủy</h4>
                    <div className="row g-3">
                        {cancelledRegistrations.map(reg => (
                            <div key={reg.id} className="col-md-6 col-xl-4">
                                <div className="card h-100 border-secondary opacity-75">
                                    <div className="card-header bg-secondary text-white d-flex justify-content-between align-items-center">
                                        <span className="badge bg-light text-secondary">
                                            {reg.ticketType === 'VIP' ? '👑 VIP' : '🎫 Thường'}
                                        </span>
                                        <small>{reg.quantity} vé</small>
                                    </div>
                                    <div className="card-body">
                                        <h5 className="card-title fw-bold text-muted">{reg.eventName}</h5>
                                        <ul className="list-unstyled mb-0">
                                            <li className="mb-1">
                                                <span className="text-muted">📅</span>{' '}
                                                {new Date(reg.eventDate).toLocaleDateString('vi-VN')}
                                            </li>
                                            <li className="mb-1">
                                                <span className="text-muted">📍</span>{' '}
                                                {reg.eventLocation}
                                            </li>
                                            {reg.cancelledAt && (
                                                <li>
                                                    <span className="text-muted">🗑️</span>{' '}
                                                    Hủy lúc: {new Date(reg.cancelledAt).toLocaleString('vi-VN')}
                                                </li>
                                            )}
                                        </ul>
                                    </div>
                                    <div className="card-footer bg-transparent">
                                        <span className="badge bg-danger w-100 py-2">Đã hủy</span>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}
        </div>
    )
}

export default function MyEventsPage() {
    return (
        <ProtectedRoute>
            <MyEventsContent />
        </ProtectedRoute>
    )
}
