'use client'
import { useEffect, useState, useCallback } from 'react'
import CreateEventForm from '@/components/CreateEventForm'
import TicketPurchase from '@/components/TicketPurchase'
import { useAuth } from '@/components/lib/auth/useAuth'

interface Event {
    id: string
    name: string
    date: string
    location: string
    description: string
    category: string
    ticketPrice: number
    vipTicketPrice?: number
    maxAttendees: number
    vipSeats?: number
    regularSeats?: number
    status: string
    createdAt: string
    registeredCount?: number
    vipSoldCount?: number
    regularSoldCount?: number
    vipRemaining?: number
    regularRemaining?: number
}

interface UserRegistration {
    id: string
    eventId: string
    ticketType: string
    quantity: number
    status: string
}

export default function HomePage() {
    const [events, setEvents] = useState<Event[]>([])
    const [showForm, setShowForm] = useState(false)
    const [loading, setLoading] = useState(true)
    const [searchTerm, setSearchTerm] = useState('')
    const [selectedCategory, setSelectedCategory] = useState('')
    const [selectedEvent, setSelectedEvent] = useState<Event | null>(null)
    const [showSearchDropdown, setShowSearchDropdown] = useState(false)
    const [showTicketModal, setShowTicketModal] = useState(false)
    const [showLoginPrompt, setShowLoginPrompt] = useState(false)
    const [userRegistrations, setUserRegistrations] = useState<UserRegistration[]>([])
    const [cancellingId, setCancellingId] = useState<string | null>(null)

    const { user, token, isAuthenticated, isAdmin } = useAuth()

    const fetchEvents = async () => {
        try {
            const response = await fetch('/api/events')
            const data = await response.json()
            if (data.success) {
                setEvents(data.data)
            }
        } catch (error) {
            console.error('Error fetching events:', error)
        } finally {
            setLoading(false)
        }
    }

    // Fetch user registrations
    const fetchUserRegistrations = useCallback(async () => {
        if (!token || !isAuthenticated) {
            setUserRegistrations([])
            return
        }
        
        try {
            const response = await fetch('/api/registrations', {
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            })
            const data = await response.json()
            if (data.success) {
                setUserRegistrations(data.data.filter((r: UserRegistration) => r.status === 'confirmed'))
            }
        } catch (error) {
            console.error('Error fetching registrations:', error)
        }
    }, [token, isAuthenticated])

    useEffect(() => {
        void fetchEvents()
    }, [])

    useEffect(() => {
        fetchUserRegistrations()
    }, [fetchUserRegistrations])

    // Check if user is registered for an event
    const getUserRegistration = (eventId: string): UserRegistration | undefined => {
        return userRegistrations.find(r => r.eventId === eventId)
    }

    // Cancel registration
    const handleCancelRegistration = async (registrationId: string, eventName: string) => {
        if (!confirm(`Bạn có chắc muốn hủy đăng ký sự kiện "${eventName}"?`)) return
        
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
                // Refresh registrations and events
                await fetchUserRegistrations()
                await fetchEvents()
                alert('Hủy đăng ký thành công!')
            } else {
                alert(data.error || 'Có lỗi xảy ra')
            }
        } catch (error) {
            console.error('Error cancelling:', error)
            alert('Có lỗi xảy ra khi hủy đăng ký')
        } finally {
            setCancellingId(null)
        }
    }

    // Hàm tính trạng thái tự động của event
    type EventStatus = 'UPCOMING' | 'ONGOING' | 'FINISHED' | 'FULL'
    
    const getEventStatus = (event: Event): { status: EventStatus; label: string; color: string; icon: string } => {
        const eventDate = new Date(event.date)
        const today = new Date()
        const registeredCount = event.registeredCount || 0
        const maxAttendees = event.maxAttendees || 100
        
        // Reset time để so sánh ngày
        const eventDay = new Date(eventDate.getFullYear(), eventDate.getMonth(), eventDate.getDate())
        const todayDay = new Date(today.getFullYear(), today.getMonth(), today.getDate())
        
        // Ưu tiên 1: Đã đủ người
        if (registeredCount >= maxAttendees) {
            return { status: 'FULL', label: 'Đã đủ người', color: 'danger', icon: '🚫' }
        }
        
        // Ưu tiên 2: Đã qua ngày
        if (eventDay < todayDay) {
            return { status: 'FINISHED', label: 'Đã kết thúc', color: 'secondary', icon: '✅' }
        }
        
        // Ưu tiên 3: Đúng ngày hiện tại
        if (eventDay.getTime() === todayDay.getTime()) {
            return { status: 'ONGOING', label: 'Đang diễn ra', color: 'success', icon: '🔴' }
        }
        
        // Mặc định: Chưa diễn ra
        return { status: 'UPCOMING', label: 'Sắp diễn ra', color: 'info', icon: '📅' }
    }

    const filteredEvents = events.filter(event => {
        const matchesSearch =
            event.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
            event.location.toLowerCase().includes(searchTerm.toLowerCase())
        const matchesCategory = !selectedCategory || event.category === selectedCategory
        return matchesSearch && matchesCategory
    })

    const categories = Array.from(new Set(events.map(event => event.category)))

    // Danh sách sự kiện gợi ý khi tìm kiếm
    const searchSuggestions = events.filter(event => {
        if (!searchTerm.trim()) return false
        return event.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
               event.location.toLowerCase().includes(searchTerm.toLowerCase())
    }).slice(0, 5)

    // Xử lý chọn sự kiện từ dropdown
    const handleSelectEventFromSearch = (event: Event) => {
        setSearchTerm(event.name)
        setShowSearchDropdown(false)
        handleTicketPurchase(event)
    }

    const handleTicketPurchase = (event: Event) => {
        if (!isAuthenticated) {
            setSelectedEvent(event)
            setShowLoginPrompt(true)
            return
        }
        setSelectedEvent(event)
        setShowTicketModal(true)
    }

    const closeTicketModal = () => {
        setShowTicketModal(false)
        setSelectedEvent(null)
        // Refresh registrations after closing modal
        fetchUserRegistrations()
    }

    const closeLoginPrompt = () => {
        setShowLoginPrompt(false)
        setSelectedEvent(null)
    }

    if (loading) {
        return (
            <div className="d-flex flex-column align-items-center justify-content-center" style={{ minHeight: '60vh' }}>
                <div className="spinner-border text-primary mb-3" role="status">
                    <span className="visually-hidden">Loading...</span>
                </div>
                <p className="text-muted">Đang tải sự kiện...</p>
            </div>
        )
    }

    return (
        <div className="container py-4">
            {/* Header */}
            <div className="d-flex flex-wrap justify-content-between align-items-center mb-4 gap-3">
                <div>
                    <h1 className="display-5 fw-bold text-dark mb-1">🎫 Sự Kiện</h1>
                    <p className="text-muted mb-0">Khám phá và đặt vé các sự kiện sắp diễn ra</p>
                </div>
                {/* Chỉ Admin mới thấy nút tạo sự kiện */}
                {isAdmin && (
                    <button
                        onClick={() => setShowForm(!showForm)}
                        className="btn btn-primary btn-lg"
                    >
                        {showForm ? '✕ Hủy' : '+ Tạo Sự Kiện'}
                    </button>
                )}
            </div>

            {/* Search & Filter */}
            <div className="card mb-4 shadow-sm">
                <div className="card-body">
                    <div className="row g-3">
                        {/* Tìm kiếm sự kiện với dropdown gợi ý */}
                        <div className="col-12">
                            <label className="form-label fw-medium">🔍 Tìm kiếm sự kiện</label>
                            <div className="position-relative">
                                <input
                                    type="text"
                                    className="form-control form-control-lg"
                                    value={searchTerm}
                                    onChange={(e) => {
                                        setSearchTerm(e.target.value)
                                        setShowSearchDropdown(true)
                                    }}
                                    onFocus={() => setShowSearchDropdown(true)}
                                    onBlur={() => setTimeout(() => setShowSearchDropdown(false), 200)}
                                    placeholder="Nhập tên sự kiện hoặc địa điểm để tìm kiếm..."
                                />
                                {/* Dropdown gợi ý sự kiện */}
                                {showSearchDropdown && searchSuggestions.length > 0 && (
                                    <div className="position-absolute w-100 mt-1 bg-white border rounded shadow-lg" style={{ zIndex: 1000, maxHeight: '300px', overflowY: 'auto' }}>
                                        <div className="p-2 bg-light border-bottom">
                                            <small className="text-muted fw-medium">📋 Chọn sự kiện ({searchSuggestions.length} kết quả)</small>
                                        </div>
                                        {searchSuggestions.map(event => {
                                            const eventStatus = getEventStatus(event)
                                            return (
                                                <div
                                                    key={event.id}
                                                    className="p-3 border-bottom cursor-pointer hover-bg-light"
                                                    style={{ cursor: 'pointer' }}
                                                    onMouseDown={() => handleSelectEventFromSearch(event)}
                                                    onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#f8f9fa'}
                                                    onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'white'}
                                                >
                                                    <div className="d-flex justify-content-between align-items-start">
                                                        <div className="flex-grow-1">
                                                            <div className="fw-bold text-primary">{event.name}</div>
                                                            <div className="small text-muted mt-1">
                                                                <span className="me-3">📅 {new Date(event.date).toLocaleDateString('vi-VN')}</span>
                                                                <span>📍 {event.location}</span>
                                                            </div>
                                                            <div className="small mt-1">
                                                                <span className="badge bg-secondary me-2">{event.category}</span>
                                                                <span className="text-success fw-medium">${event.ticketPrice}</span>
                                                            </div>
                                                        </div>
                                                        <div className="text-end">
                                                            <span className={`badge bg-${eventStatus.color}`}>
                                                                {eventStatus.icon} {eventStatus.label}
                                                            </span>
                                                        </div>
                                                    </div>
                                                </div>
                                            )
                                        })}
                                    </div>
                                )}
                                {searchTerm && (
                                    <button 
                                        className="btn btn-sm position-absolute"
                                        style={{ right: '10px', top: '50%', transform: 'translateY(-50%)' }}
                                        onClick={() => setSearchTerm('')}
                                    >
                                        ✕
                                    </button>
                                )}
                            </div>
                        </div>
                        
                        {/* Lọc theo danh mục - Dạng button */}
                        <div className="col-12">
                            <label className="form-label fw-medium">📂 Lọc theo danh mục</label>
                            <div className="d-flex flex-wrap gap-2">
                                <button
                                    className={`btn ${selectedCategory === '' ? 'btn-primary' : 'btn-outline-primary'}`}
                                    onClick={() => setSelectedCategory('')}
                                >
                                    Tất cả ({events.length})
                                </button>
                                {categories.map(category => {
                                    const count = events.filter(e => e.category === category).length
                                    return (
                                        <button
                                            key={category}
                                            className={`btn ${selectedCategory === category ? 'btn-primary' : 'btn-outline-secondary'}`}
                                            onClick={() => setSelectedCategory(category)}
                                        >
                                            {category} ({count})
                                        </button>
                                    )
                                })}
                            </div>
                        </div>

                        {/* Thống kê nhanh */}
                        <div className="col-12">
                            <div className="row g-2">
                                <div className="col-auto">
                                    <span className="badge bg-light text-dark border px-3 py-2">
                                        📊 Tìm thấy: <strong className="text-primary">{filteredEvents.length}</strong> sự kiện
                                    </span>
                                </div>
                                {selectedCategory && (
                                    <div className="col-auto">
                                        <span className="badge bg-primary px-3 py-2">
                                            Danh mục: {selectedCategory}
                                            <button 
                                                className="btn-close btn-close-white ms-2" 
                                                style={{ fontSize: '0.6rem' }}
                                                onClick={() => setSelectedCategory('')}
                                            ></button>
                                        </span>
                                    </div>
                                )}
                                {searchTerm && (
                                    <div className="col-auto">
                                        <span className="badge bg-info px-3 py-2">
                                            Từ khóa: &quot;{searchTerm}&quot;
                                            <button 
                                                className="btn-close btn-close-white ms-2" 
                                                style={{ fontSize: '0.6rem' }}
                                                onClick={() => setSearchTerm('')}
                                            ></button>
                                        </span>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Create Event Form - Chỉ Admin mới thấy */}
            {isAdmin && showForm && <CreateEventForm onEventCreated={fetchEvents} />}

            {/* Events Grid */}
            {filteredEvents.length === 0 ? (
                <div className="card text-center py-5">
                    <div className="card-body">
                        <h4 className="text-muted">Không tìm thấy sự kiện</h4>
                        <p className="text-muted">Hãy thử thay đổi từ khóa tìm kiếm hoặc tạo sự kiện mới</p>
                    </div>
                </div>
            ) : (
                <div className="row row-cols-1 row-cols-md-2 row-cols-xl-3 g-4">
                    {filteredEvents.map((event) => {
                        const vipPrice = event.vipTicketPrice || event.ticketPrice * 2
                        const userReg = getUserRegistration(event.id)
                        const isRegistered = !!userReg
                        const registeredCount = event.registeredCount || 0
                        const maxAttendees = event.maxAttendees || 100
                        const availableSpots = maxAttendees - registeredCount
                        const fillPercentage = Math.min((registeredCount / maxAttendees) * 100, 100)
                        
                        // VIP ticket availability
                        const vipSeats = event.vipSeats || Math.floor(maxAttendees * 0.2)
                        const vipRemaining = event.vipRemaining ?? (vipSeats - (event.vipSoldCount || 0))
                        const isVipSoldOut = vipRemaining <= 0
                        
                        // Tính trạng thái tự động
                        const eventStatus = getEventStatus(event)
                        const isFull = eventStatus.status === 'FULL'
                        const isFinished = eventStatus.status === 'FINISHED'
                        const isOngoing = eventStatus.status === 'ONGOING'
                        const isUpcoming = eventStatus.status === 'UPCOMING'
                        
                        // Determine progress bar color based on fill percentage
                        const getProgressColor = () => {
                            if (fillPercentage >= 100) return 'bg-danger'
                            if (fillPercentage >= 80) return 'bg-warning'
                            if (fillPercentage >= 50) return 'bg-info'
                            return 'bg-success'
                        }
                        
                        // Card border color based on status
                        const getCardBorderClass = () => {
                            if (isRegistered) return 'border-success border-2'
                            if (isFull) return 'border-danger border-2'
                            if (isFinished) return 'border-secondary'
                            if (isOngoing) return 'border-success border-2 shadow-lg'
                            return ''
                        }

                        return (
                            <div key={event.id} className="col">
                                <div className={`card h-100 ${getCardBorderClass()}`}>
                                    {/* Status banner for FULL, FINISHED, or ONGOING */}
                                    {!isRegistered && (isFull || isFinished || isOngoing) && (
                                        <div className={`card-header bg-${eventStatus.color} text-white py-2 text-center`}>
                                            <strong>{eventStatus.icon} {eventStatus.label.toUpperCase()}</strong>
                                        </div>
                                    )}
                                    {/* Registration badge */}
                                    {isRegistered && (
                                        <div className="card-header bg-success text-white py-1 text-center small">
                                            ✅ Bạn đã đăng ký ({userReg.quantity} vé {userReg.ticketType})
                                        </div>
                                    )}
                                    <div className="card-body">
                                        <div className="d-flex justify-content-between align-items-start mb-3">
                                            <h5 className="card-title fw-bold mb-0">{event.name}</h5>
                                            <div className="d-flex flex-column gap-1 align-items-end">
                                                <span className={`badge bg-${eventStatus.color}`}>
                                                    {eventStatus.icon} {eventStatus.status}
                                                </span>
                                            </div>
                                        </div>

                                        <ul className="list-unstyled mb-3">
                                            <li className="mb-2">
                                                <span className="text-muted">📅 Ngày:</span>{' '}
                                                <strong>{new Date(event.date).toLocaleDateString('vi-VI')}</strong>
                                            </li>
                                            <li className="mb-2">
                                                <span className="text-muted">📍 Địa điểm:</span>{' '}
                                                <strong>{event.location}</strong>
                                            </li>
                                            <li className="mb-2">
                                                <span className="text-muted">🏷️ Danh mục:</span>{' '}
                                                <span className="badge bg-secondary">{event.category}</span>
                                            </li>
                                            <li className="mb-1">
                                                <span className="text-warning">👑 VIP:</span>{' '}
                                                <strong className="text-warning">${vipPrice}</strong>
                                                {isVipSoldOut ? (
                                                    <span className="badge bg-danger ms-2">HẾT VÉ</span>
                                                ) : vipRemaining <= 5 ? (
                                                    <span className="badge bg-warning text-dark ms-2">Còn {vipRemaining}!</span>
                                                ) : (
                                                    <span className="text-muted small ms-2">(còn {vipRemaining}/{vipSeats})</span>
                                                )}
                                            </li>
                                            <li>
                                                <span className="text-primary">🎫 Thường:</span>{' '}
                                                <strong className="text-primary">${event.ticketPrice}</strong>
                                            </li>
                                        </ul>

                                        {/* Capacity Progress Bar */}
                                        <div className="mb-3">
                                            <div className="d-flex justify-content-between align-items-center mb-1">
                                                <small className="text-muted">👥 Số người đăng ký</small>
                                                <small className={`fw-bold ${isFull ? 'text-danger' : availableSpots <= 10 ? 'text-warning' : 'text-success'}`}>
                                                    {registeredCount}/{maxAttendees}
                                                </small>
                                            </div>
                                            <div className="progress" style={{ height: '8px' }}>
                                                <div 
                                                    className={`progress-bar ${getProgressColor()}`}
                                                    role="progressbar"
                                                    style={{ width: `${fillPercentage}%` }}
                                                    aria-valuenow={fillPercentage}
                                                    aria-valuemin={0}
                                                    aria-valuemax={100}
                                                ></div>
                                            </div>
                                            <div className="text-end mt-1">
                                                {isFull ? (
                                                    <small className="text-danger fw-bold">❌ Hết chỗ</small>
                                                ) : availableSpots <= 10 ? (
                                                    <small className="text-warning fw-bold">⚠️ Còn {availableSpots} chỗ</small>
                                                ) : (
                                                    <small className="text-success">✓ Còn {availableSpots} chỗ trống</small>
                                                )}
                                            </div>
                                        </div>

                                        {event.description && (
                                            <p className="card-text text-muted small bg-light rounded p-2 mb-3">
                                                {event.description}
                                            </p>
                                        )}
                                    </div>
                                    <div className="card-footer bg-transparent border-0 pb-3">
                                        {isRegistered ? (
                                            <div className="d-flex gap-2">
                                                <button
                                                    onClick={() => handleTicketPurchase(event)}
                                                    className="btn btn-outline-primary flex-fill"
                                                >
                                                    📋 Xem Chi Tiết
                                                </button>
                                                {!isFinished && (
                                                    <button
                                                        onClick={() => handleCancelRegistration(userReg.id, event.name)}
                                                        disabled={cancellingId === userReg.id}
                                                        className="btn btn-outline-danger flex-fill"
                                                    >
                                                        {cancellingId === userReg.id ? (
                                                            <span className="spinner-border spinner-border-sm"></span>
                                                        ) : (
                                                            '❌ Hủy'
                                                        )}
                                                    </button>
                                                )}
                                            </div>
                                        ) : isFinished ? (
                                            <button disabled className="btn btn-secondary w-100">
                                                ✅ Sự kiện đã kết thúc
                                            </button>
                                        ) : isFull ? (
                                            <div className="text-center">
                                                <button disabled className="btn btn-danger w-100 mb-2">
                                                    🚫 Đã đủ người - Không thể đăng ký
                                                </button>
                                                <small className="text-muted">
                                                    Đã có {registeredCount}/{maxAttendees} người đăng ký
                                                </small>
                                            </div>
                                        ) : isOngoing ? (
                                            <button
                                                onClick={() => handleTicketPurchase(event)}
                                                className="btn btn-success w-100"
                                            >
                                                🔴 ĐANG DIỄN RA - Đặt Vé Ngay! {availableSpots <= 10 && <span className="badge bg-warning text-dark ms-1">Còn {availableSpots}!</span>}
                                            </button>
                                        ) : (
                                            <button
                                                onClick={() => handleTicketPurchase(event)}
                                                className="btn btn-primary w-100"
                                            >
                                                🎟️ Đặt Vé {availableSpots <= 10 && <span className="badge bg-warning text-dark ms-1">Còn {availableSpots}!</span>}
                                            </button>
                                        )}
                                    </div>
                                </div>
                            </div>
                        )
                    })}
                </div>
            )}

            {/* Ticket Purchase Modal */}
            {showTicketModal && selectedEvent && (
                <TicketPurchase
                    event={selectedEvent}
                    onClose={closeTicketModal}
                    onTicketPurchased={fetchEvents}
                />
            )}

            {/* Login Prompt Modal - Hiện khi user chưa đăng nhập muốn đặt vé */}
            {showLoginPrompt && (
                <div className="modal show d-block" style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}>
                    <div className="modal-dialog modal-dialog-centered">
                        <div className="modal-content">
                            <div className="modal-header bg-warning">
                                <h5 className="modal-title">🔐 Yêu Cầu Đăng Nhập</h5>
                                <button
                                    type="button"
                                    className="btn-close"
                                    onClick={() => setShowLoginPrompt(false)}
                                ></button>
                            </div>
                            <div className="modal-body text-center py-4">
                                <div className="mb-3">
                                    <span style={{ fontSize: '4rem' }}>🎫</span>
                                </div>
                                <h5 className="mb-3">Bạn cần đăng nhập để đặt vé</h5>
                                {selectedEvent && (
                                    <p className="text-muted mb-0">
                                        Sự kiện: <strong>{selectedEvent.name}</strong>
                                    </p>
                                )}
                            </div>
                            <div className="modal-footer justify-content-center gap-2">
                                <button
                                    className="btn btn-outline-secondary"
                                    onClick={() => setShowLoginPrompt(false)}
                                >
                                    Hủy
                                </button>
                                <a href="/login" className="btn btn-primary">
                                    🔑 Đăng Nhập
                                </a>
                                <a href="/login?tab=register" className="btn btn-success">
                                    📝 Đăng Ký
                                </a>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    )
}