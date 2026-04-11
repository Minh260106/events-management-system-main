'use client'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { useAuth } from '@/components/lib/auth/useAuth'
import RevenueChart from '@/components/RevenueChart'

interface DashboardStats {
    totalEvents: number
    totalUsers: number
    totalTickets: number
    totalRevenue: number
    upcomingEvents: any[]
    topEvents: any[]
    eventCategories: any[]
}

interface AdminRegistration {
    id: string
    eventName: string
    eventDate: string
    customerName: string
    customerEmail: string
    ticketType: string
    quantity: number
    seats: Array<{ id: string; row?: string; number?: number }>
    totalAmount: number
    paymentStatus: string
    registeredAt: string
}

export default function AdminDashboard() {
    const { token } = useAuth()
    const [stats, setStats] = useState<DashboardStats | null>(null)
    const [loading, setLoading] = useState(true)
    const [activeTab, setActiveTab] = useState('overview')
    const [deleting, setDeleting] = useState<string | null>(null)
    const [registrations, setRegistrations] = useState<AdminRegistration[]>([])
    const [loadingRegistrations, setLoadingRegistrations] = useState(false)
    const [ticketEmailFilter, setTicketEmailFilter] = useState('')
    const [ticketEventFilter, setTicketEventFilter] = useState('')
    const [ticketPaymentFilter, setTicketPaymentFilter] = useState<'all' | 'completed' | 'pending'>('all')
    const [ticketSortBy, setTicketSortBy] = useState<'newest' | 'oldest' | 'amountDesc' | 'amountAsc'>('newest')

    const fetchDashboardData = useCallback(async () => {
        try {
            const [eventsResponse] = await Promise.all([
                fetch('/api/events')
            ])

            const eventsData = await eventsResponse.json()

            const totalTickets = eventsData.data?.reduce((sum: number, event: any) => sum + (event.ticketsSold || 0), 0) || 0
            const totalRevenue = eventsData.data?.reduce((sum: number, event: any) => {
                return sum + ((event.ticketsSold || 0) * 50)
            }, 0) || 0

            setStats({
                totalEvents: eventsData.data?.length || 0,
                totalUsers: 0,
                totalTickets,
                totalRevenue,
                upcomingEvents: eventsData.data?.filter((event: any) => new Date(event.date) > new Date()) || [],
                topEvents: eventsData.data?.slice(0, 5) || [],
                eventCategories: Array.from(new Set(eventsData.data?.map((event: any) => event.category).filter(Boolean))) || []
            })
        } catch (error) {
            console.error('Error fetching dashboard data:', error)
        } finally {
            setLoading(false)
        }
    }, [])

    const fetchAdminRegistrations = useCallback(async () => {
        if (!token) {
            return
        }

        setLoadingRegistrations(true)
        try {
            const response = await fetch('/api/admin/registrations?limit=300', {
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            })
            const data = await response.json()
            if (data.success) {
                setRegistrations(data.data || [])
            }
        } catch (error) {
            console.error('Error fetching registrations:', error)
        } finally {
            setLoadingRegistrations(false)
        }
    }, [token])

    useEffect(() => {
        void fetchDashboardData()
        void fetchAdminRegistrations()
    }, [fetchDashboardData, fetchAdminRegistrations])

    const handleDeleteEvent = async (eventId: string, eventName: string) => {
        if (!confirm(`Bạn có chắc muốn xóa sự kiện "${eventName}"?\nHành động này không thể hoàn tác và sẽ xóa tất cả đăng ký liên quan.`)) {
            return
        }
        
        setDeleting(eventId)
        try {
            const response = await fetch(`/api/events/${eventId}`, {
                method: 'DELETE',
                headers: {
                    'Authorization': token ? `Bearer ${token}` : ''
                }
            })
            
            const data = await response.json()
            
            if (data.success) {
                alert('Xóa sự kiện thành công!')
                await fetchDashboardData() // Refresh data
            } else {
                alert('Lỗi: ' + (data.error || 'Không thể xóa sự kiện'))
            }
        } catch (error) {
            console.error('Error deleting event:', error)
            alert('Lỗi khi xóa sự kiện')
        } finally {
            setDeleting(null)
        }
    }

    const handleDeleteRegistration = async (registration: AdminRegistration) => {
        if (!confirm(`Xóa vé của ${registration.customerName} cho sự kiện "${registration.eventName}"?`)) {
            return
        }

        setDeleting(registration.id)
        try {
            const response = await fetch(`/api/registrations/${registration.id}`, {
                method: 'DELETE',
                headers: {
                    'Authorization': token ? `Bearer ${token}` : ''
                }
            })

            const data = await response.json()
            if (data.success) {
                alert('Đã xóa vé thành công')
                await fetchAdminRegistrations()
                await fetchDashboardData()
            } else {
                alert('Lỗi: ' + (data.error || 'Không thể xóa vé'))
            }
        } catch (error) {
            console.error('Error deleting registration:', error)
            alert('Lỗi khi xóa vé')
        } finally {
            setDeleting(null)
        }
    }

    const filteredRegistrations = useMemo(() => {
        const emailKeyword = ticketEmailFilter.trim().toLowerCase()
        const eventKeyword = ticketEventFilter.trim().toLowerCase()

        const filtered = registrations.filter((registration) => {
            const emailMatched = !emailKeyword || String(registration.customerEmail || '').toLowerCase().includes(emailKeyword)
            const eventMatched = !eventKeyword || String(registration.eventName || '').toLowerCase().includes(eventKeyword)
            const paymentStatus = String(registration.paymentStatus || '').toLowerCase()
            const paymentMatched = ticketPaymentFilter === 'all' || paymentStatus === ticketPaymentFilter
            return emailMatched && eventMatched && paymentMatched
        })

        const sorted = [...filtered]
        sorted.sort((a, b) => {
            if (ticketSortBy === 'amountDesc') {
                return Number(b.totalAmount || 0) - Number(a.totalAmount || 0)
            }

            if (ticketSortBy === 'amountAsc') {
                return Number(a.totalAmount || 0) - Number(b.totalAmount || 0)
            }

            const timeA = new Date(a.registeredAt).getTime()
            const timeB = new Date(b.registeredAt).getTime()
            if (ticketSortBy === 'oldest') {
                return timeA - timeB
            }

            return timeB - timeA
        })

        return sorted
    }, [registrations, ticketEmailFilter, ticketEventFilter, ticketPaymentFilter, ticketSortBy])

    if (loading) {
        return (
            <div className="d-flex justify-content-center align-items-center" style={{ minHeight: '40vh' }}>
                <div className="spinner-border text-primary" role="status">
                    <span className="visually-hidden">Loading...</span>
                </div>
            </div>
        )
    }

    return (
        <div className="container-fluid py-5" style={{ backgroundColor: '#f8f9fa' }}>
            <div className="mb-5">
                <h1 className="display-6 fw-bold mb-2">📊 Bảng Điều Khiển Quản Trị</h1>
                <p className="text-muted">Quản lý sự kiện, doanh thu và vé bán vé</p>
            </div>

            {/* Enhanced Stats Cards */}
            <div className="row g-4 mb-5">
                <div className="col-sm-6 col-xl-3">
                    <div className="card shadow-sm border-0 h-100" style={{ borderLeft: '4px solid #0088FE' }}>
                        <div className="card-body">
                            <div className="d-flex justify-content-between align-items-start">
                                <div>
                                    <p className="small text-muted fw-medium mb-2">📅 Tổng Sự Kiện</p>
                                    <p className="h2 fw-bold mb-0 text-primary">{stats?.totalEvents || 0}</p>
                                </div>
                                <div className="text-primary" style={{ fontSize: '2.5rem' }}>📅</div>
                            </div>
                        </div>
                    </div>
                </div>
                <div className="col-sm-6 col-xl-3">
                    <div className="card shadow-sm border-0 h-100" style={{ borderLeft: '4px solid #00C49F' }}>
                        <div className="card-body">
                            <div className="d-flex justify-content-between align-items-start">
                                <div>
                                    <p className="small text-muted fw-medium mb-2">👥 Tổng Người Dùng</p>
                                    <p className="h2 fw-bold mb-0" style={{ color: '#00C49F' }}>{stats?.totalUsers || 0}</p>
                                </div>
                                <div style={{ color: '#00C49F', fontSize: '2.5rem' }}>👥</div>
                            </div>
                        </div>
                    </div>
                </div>
                <div className="col-sm-6 col-xl-3">
                    <div className="card shadow-sm border-0 h-100" style={{ borderLeft: '4px solid #FFBB28' }}>
                        <div className="card-body">
                            <div className="d-flex justify-content-between align-items-start">
                                <div>
                                    <p className="small text-muted fw-medium mb-2">🎫 Tổng Vé Đã Bán</p>
                                    <p className="h2 fw-bold mb-0" style={{ color: '#FFBB28' }}>{stats?.totalTickets || 0}</p>
                                </div>
                                <div style={{ color: '#FFBB28', fontSize: '2.5rem' }}>🎫</div>
                            </div>
                        </div>
                    </div>
                </div>
                <div className="col-sm-6 col-xl-3">
                    <div className="card shadow-sm border-0 h-100" style={{ borderLeft: '4px solid #FF8042' }}>
                        <div className="card-body">
                            <div className="d-flex justify-content-between align-items-start">
                                <div>
                                    <p className="small text-muted fw-medium mb-2">💰 Tổng Doanh Thu</p>
                                    <p className="h2 fw-bold mb-0" style={{ color: '#FF8042' }}>${stats?.totalRevenue?.toLocaleString() || 0}</p>
                                </div>
                                <div style={{ color: '#FF8042', fontSize: '2.5rem' }}>💰</div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Navigation Tabs */}
            <ul className="nav nav-tabs mb-4 border-bottom">
                <li className="nav-item">
                    <button
                        className={`nav-link fw-semibold ${activeTab === 'overview' ? 'active border-bottom border-primary' : ''}`}
                        style={{
                            color: activeTab === 'overview' ? '#0088FE' : '#6c757d',
                            borderBottom: activeTab === 'overview' ? '3px solid #0088FE' : 'none'
                        }}
                        onClick={() => setActiveTab('overview')}
                    >
                        📈 Tổng Quan
                    </button>
                </li>
                <li className="nav-item">
                    <button
                        className={`nav-link fw-semibold ${activeTab === 'events' ? 'active' : ''}`}
                        style={{
                            color: activeTab === 'events' ? '#0088FE' : '#6c757d',
                            borderBottom: activeTab === 'events' ? '3px solid #0088FE' : 'none'
                        }}
                        onClick={() => setActiveTab('events')}
                    >
                        🗓️ Sự Kiện
                    </button>
                </li>
                <li className="nav-item">
                    <button
                        className={`nav-link fw-semibold ${activeTab === 'tickets' ? 'active' : ''}`}
                        style={{
                            color: activeTab === 'tickets' ? '#0088FE' : '#6c757d',
                            borderBottom: activeTab === 'tickets' ? '3px solid #0088FE' : 'none'
                        }}
                        onClick={() => setActiveTab('tickets')}
                    >
                        🎟️ Vé Người Dùng
                    </button>
                </li>
                <li className="nav-item ms-auto">
                    <a
                        href="/admin/reports"
                        className="nav-link fw-semibold"
                        style={{ color: '#dc3545' }}
                    >
                        📋 Báo Cáo
                    </a>
                </li>
            </ul>

            {activeTab === 'overview' && (
                <div className="row g-4">
                    {/* Revenue Chart */}
                    <div className="col-lg-6">
                        <div className="card shadow-sm border-0 h-100">
                            <div className="card-body">
                                <h5 className="card-title fw-bold mb-4">💹 Thống Kế Doanh Thu Theo Danh Mục</h5>
                                <RevenueChart events={stats?.topEvents || []} />
                            </div>
                        </div>
                    </div>

                    {/* Upcoming Events */}
                    <div className="col-lg-6">
                        <div className="card shadow-sm border-0 h-100">
                            <div className="card-body">
                                <h5 className="card-title fw-bold mb-4">🗓️ Sự Kiện Sắp Diễn Ra</h5>
                                <div className="d-grid gap-3">
                                    {stats?.upcomingEvents && stats.upcomingEvents.length > 0 ? (
                                        stats.upcomingEvents.map((event: any) => (
                                            <div key={event.id} className="border rounded-3 p-3" style={{ backgroundColor: '#f8f9fa', borderLeft: '4px solid #0088FE' }}>
                                                <div className="d-flex justify-content-between align-items-start">
                                                    <div className="flex-grow-1">
                                                        <p className="fw-semibold mb-2" style={{ fontSize: '0.95rem' }}>{event.name}</p>
                                                        <p className="small text-muted mb-1">📅 {new Date(event.date).toLocaleDateString('vi-VN')} • 📍 {event.location}</p>
                                                        <p className="small mb-0">
                                                            <span className="badge bg-info text-dark">🎫 {event.ticketsSold || 0} vé</span>
                                                        </p>
                                                    </div>
                                                    <button
                                                        className="btn btn-sm btn-outline-danger ms-2"
                                                        onClick={() => handleDeleteEvent(event.id, event.name)}
                                                        disabled={deleting === event.id}
                                                    >
                                                        {deleting === event.id ? <span className="spinner-border spinner-border-sm" /> : '🗑️'}
                                                    </button>
                                                </div>
                                            </div>
                                        ))
                                    ) : (
                                        <div className="text-center p-5 border border-dashed rounded-3">
                                            <p className="text-muted mb-0">📭 Không có sự kiện sắp diễn ra</p>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Quick Actions */}
                    <div className="col-12">
                        <div className="card shadow-sm border-0">
                            <div className="card-body">
                                <h5 className="card-title fw-bold mb-4">⚡ Hành Động Nhanh</h5>
                                <div className="row g-2">
                                    <div className="col-md-4">
                                        <button
                                            onClick={() => window.location.href = '/'}
                                            className="btn btn-primary w-100 fw-semibold"
                                            style={{ padding: '10px' }}
                                        >
                                            ➕ Tạo Sự Kiện Mới
                                        </button>
                                    </div>
                                    <div className="col-md-4">
                                        <button
                                            onClick={fetchDashboardData}
                                            className="btn btn-info text-white w-100 fw-semibold"
                                            style={{ padding: '10px' }}
                                        >
                                            🔄 Làm Mới Dữ Liệu
                                        </button>
                                    </div>
                                    <div className="col-md-4">
                                        <button
                                            onClick={async () => {
                                                try {
                                                    const response = await fetch('/api/events')
                                                    const data = await response.json()
                                                    alert(`✅ Có ${data.data?.length || 0} sự kiện trong hệ thống`)
                                                } catch (error) {
                                                    alert('❌ Lỗi khi tải dữ liệu')
                                                }
                                            }}
                                            className="btn btn-success w-100 fw-semibold"
                                            style={{ padding: '10px' }}
                                        >
                                            📊 Xem Thống Kê
                                        </button>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {activeTab === 'events' && (
                <div className="card shadow-sm">
                    <div className="card-body">
                        <h5 className="card-title fw-semibold mb-3">📊 Phân Tích Sự Kiện</h5>

                        {stats?.eventCategories && stats.eventCategories.length > 0 && (
                            <div className="mb-4">
                                <h6 className="fw-semibold mb-2">Danh Mục Sự Kiện</h6>
                                <div className="d-flex flex-wrap gap-2">
                                    {stats.eventCategories.map((category: string, index: number) => (
                                        <span key={index} className="badge bg-secondary">
                                            {category}
                                        </span>
                                    ))}
                                </div>
                            </div>
                        )}

                        {stats?.topEvents && stats.topEvents.length > 0 && (
                            <div>
                                <h6 className="fw-semibold mb-2">Danh Sách Sự Kiện</h6>
                                <div className="table-responsive">
                                    <table className="table table-hover">
                                        <thead>
                                            <tr>
                                                <th>Tên sự kiện</th>
                                                <th>Ngày</th>
                                                <th>Địa điểm</th>
                                                <th>Vé đã bán</th>
                                                <th>Hành động</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {stats.topEvents.map((event: any) => (
                                                <tr key={event.id}>
                                                    <td className="fw-medium">{event.name}</td>
                                                    <td>{new Date(event.date).toLocaleDateString('vi-VN')}</td>
                                                    <td>{event.location}</td>
                                                    <td>🎫 {event.ticketsSold || 0}</td>
                                                    <td>
                                                        <button
                                                            className="btn btn-sm btn-outline-danger"
                                                            onClick={() => handleDeleteEvent(event.id, event.name)}
                                                            disabled={deleting === event.id}
                                                        >
                                                            {deleting === event.id ? (
                                                                <span className="spinner-border spinner-border-sm" />
                                                            ) : (
                                                                '🗑️ Xóa'
                                                            )}
                                                        </button>
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        )}

                        {(!stats?.eventCategories || stats.eventCategories.length === 0) &&
                            (!stats?.topEvents || stats.topEvents.length === 0) && (
                                <p className="text-muted">
                                    Tính năng phân tích chi tiết đang được phát triển...
                                </p>
                            )}
                    </div>
                </div>
            )}

            {activeTab === 'tickets' && (
                <div className="card shadow-sm">
                    <div className="card-body">
                        <div className="d-flex justify-content-between align-items-center mb-3">
                            <h5 className="card-title fw-semibold mb-0">🎟️ Quản Lý Vé Người Dùng</h5>
                            <button onClick={fetchAdminRegistrations} className="btn btn-outline-primary btn-sm">
                                🔄 Làm mới
                            </button>
                        </div>

                        <div className="row g-2 mb-3">
                            <div className="col-md-3">
                                <label className="form-label small mb-1">Lọc theo email</label>
                                <input
                                    type="text"
                                    className="form-control"
                                    placeholder="Nhập email người dùng..."
                                    value={ticketEmailFilter}
                                    onChange={(e) => setTicketEmailFilter(e.target.value)}
                                />
                            </div>
                            <div className="col-md-3">
                                <label className="form-label small mb-1">Lọc theo tên sự kiện</label>
                                <input
                                    type="text"
                                    className="form-control"
                                    placeholder="Nhập tên sự kiện..."
                                    value={ticketEventFilter}
                                    onChange={(e) => setTicketEventFilter(e.target.value)}
                                />
                            </div>
                            <div className="col-md-3">
                                <label className="form-label small mb-1">Trạng thái thanh toán</label>
                                <select
                                    className="form-select"
                                    value={ticketPaymentFilter}
                                    onChange={(e) => setTicketPaymentFilter(e.target.value as 'all' | 'completed' | 'pending')}
                                >
                                    <option value="all">Tất cả</option>
                                    <option value="completed">Đã thanh toán</option>
                                    <option value="pending">Chờ thanh toán</option>
                                </select>
                            </div>
                            <div className="col-md-3">
                                <label className="form-label small mb-1">Sắp xếp</label>
                                <select
                                    className="form-select"
                                    value={ticketSortBy}
                                    onChange={(e) => setTicketSortBy(e.target.value as 'newest' | 'oldest' | 'amountDesc' | 'amountAsc')}
                                >
                                    <option value="newest">Mới nhất trước</option>
                                    <option value="oldest">Cũ nhất trước</option>
                                    <option value="amountDesc">Số tiền cao đến thấp</option>
                                    <option value="amountAsc">Số tiền thấp đến cao</option>
                                </select>
                            </div>
                            <div className="col-12 d-flex justify-content-end mt-1">
                                <button
                                    className="btn btn-outline-secondary w-100"
                                    onClick={() => {
                                        setTicketEmailFilter('')
                                        setTicketEventFilter('')
                                        setTicketPaymentFilter('all')
                                        setTicketSortBy('newest')
                                    }}
                                >
                                    Xóa lọc
                                </button>
                            </div>
                        </div>

                        <p className="small text-muted mb-3">
                            Hiển thị {filteredRegistrations.length}/{registrations.length} yêu cầu đặt vé
                        </p>

                        {loadingRegistrations ? (
                            <div className="text-center py-4">
                                <span className="spinner-border text-primary" />
                            </div>
                        ) : registrations.length === 0 ? (
                            <p className="text-muted mb-0">Chưa có vé nào được đặt.</p>
                        ) : filteredRegistrations.length === 0 ? (
                            <p className="text-muted mb-0">Không có kết quả phù hợp bộ lọc.</p>
                        ) : (
                            <div className="table-responsive">
                                <table className="table table-hover align-middle">
                                    <thead>
                                        <tr>
                                            <th>Người dùng</th>
                                            <th>Sự kiện</th>
                                            <th>Loại vé</th>
                                            <th>Số lượng</th>
                                            <th>Ghế</th>
                                            <th>Thanh toán</th>
                                            <th>Thời gian</th>
                                            <th>Hành động</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {filteredRegistrations.map((registration) => (
                                            <tr key={registration.id}>
                                                <td>
                                                    <div className="fw-semibold">{registration.customerName}</div>
                                                    <small className="text-muted">{registration.customerEmail}</small>
                                                </td>
                                                <td>
                                                    <div className="fw-medium">{registration.eventName}</div>
                                                    <small className="text-muted">
                                                        {new Date(registration.eventDate).toLocaleDateString('vi-VN')}
                                                    </small>
                                                </td>
                                                <td>{registration.ticketType}</td>
                                                <td>{registration.quantity}</td>
                                                <td>
                                                    {registration.seats?.length
                                                        ? registration.seats.map((seat) => seat.id).join(', ')
                                                        : '-'}
                                                </td>
                                                <td>
                                                    <span className={`badge ${String(registration.paymentStatus).toLowerCase() === 'completed' ? 'bg-success' : 'bg-warning text-dark'}`}>
                                                        {registration.paymentStatus || 'pending'}
                                                    </span>
                                                    <div className="small text-muted mt-1">${registration.totalAmount.toFixed(2)}</div>
                                                </td>
                                                <td>
                                                    <small>{new Date(registration.registeredAt).toLocaleString('vi-VN')}</small>
                                                </td>
                                                <td>
                                                    <button
                                                        className="btn btn-sm btn-outline-danger"
                                                        onClick={() => handleDeleteRegistration(registration)}
                                                        disabled={deleting === registration.id}
                                                    >
                                                        {deleting === registration.id ? (
                                                            <span className="spinner-border spinner-border-sm" />
                                                        ) : (
                                                            '🗑️ Xóa vé'
                                                        )}
                                                    </button>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </div>
                </div>
            )}
        </div>
    )
}