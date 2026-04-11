'use client'
import { useEffect, useMemo, useState, useCallback } from 'react'
import Image from 'next/image'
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

interface Seat {
    id: string
    row: string
    number: number
    type: 'VIP' | 'Regular'
    isAvailable: boolean
    isSelected: boolean
}

interface ExistingRegistration {
    id: string
    ticketType: string
    quantity: number
    seats: Array<{ id: string; row: string; number: number }>
    ticketCodes: string[]
    registeredAt: string
}

interface TicketPurchaseProps {
    event: Event
    onClose: () => void
    onTicketPurchased?: () => void
}

export default function TicketPurchase({ event, onClose, onTicketPurchased }: TicketPurchaseProps) {
    const { user, token } = useAuth()
    const [ticketType, setTicketType] = useState<'VIP' | 'Regular'>('Regular')
    const [ticketQuantity, setTicketQuantity] = useState(1)
    const [seats, setSeats] = useState<Seat[]>([])
    const [customerName, setCustomerName] = useState(user?.name || '')
    const [customerEmail, setCustomerEmail] = useState(user?.email || '')
    const [paymentMethod, setPaymentMethod] = useState<'bank' | 'visa' | 'momo'>('momo')
    const [cardNumber, setCardNumber] = useState('')
    const [cardHolder, setCardHolder] = useState('')
    const [expiryDate, setExpiryDate] = useState('')
    const [cvv, setCvv] = useState('')
    const [bankName, setBankName] = useState('')
    const [accountNumber, setAccountNumber] = useState('')
    const [momoPhone, setMomoPhone] = useState('')
    const [loading, setLoading] = useState(false)
    const [checkingStatus, setCheckingStatus] = useState(true)
    const [existingRegistration, setExistingRegistration] = useState<ExistingRegistration | null>(null)
    const [error, setError] = useState<string | null>(null)
    const [eventError, setEventError] = useState<string | null>(null)

    const regularPrice = event.ticketPrice || 50
    const vipPrice = event.vipTicketPrice || regularPrice * 2
    const vipSeatCount = event.vipSeats || Math.floor(event.maxAttendees * 0.2)
    const regularSeatCount = event.regularSeats || event.maxAttendees - vipSeatCount
    
    // Số vé VIP và Regular còn lại
    const vipRemaining = event.vipRemaining ?? (vipSeatCount - (event.vipSoldCount || 0))
    const regularRemaining = event.regularRemaining ?? (regularSeatCount - (event.regularSoldCount || 0))
    const isVipSoldOut = vipRemaining <= 0
    const isRegularSoldOut = regularRemaining <= 0

    // Hàm tính trạng thái tự động của event
    type EventStatus = 'UPCOMING' | 'ONGOING' | 'FINISHED' | 'FULL'
    
    const getEventStatus = useMemo((): { status: EventStatus; label: string; color: string; icon: string } => {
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
    }, [event.date, event.registeredCount, event.maxAttendees])

    // Kiểm tra sự kiện đã kết thúc chưa
    const isEventEnded = useMemo(() => {
        return getEventStatus.status === 'FINISHED'
    }, [getEventStatus])
    
    // Kiểm tra sự kiện đã đầy chưa
    const isEventFull = useMemo(() => {
        return getEventStatus.status === 'FULL'
    }, [getEventStatus])

    // Kiểm tra còn chỗ không
    const availableSpots = useMemo(() => {
        const registered = event.registeredCount || 0
        return event.maxAttendees - registered
    }, [event.maxAttendees, event.registeredCount])

    // Max 5 tickets per event per person (limitation rule)
    const MAX_TICKETS_PER_EVENT = 5

    const maxTicketsForType = useMemo(() => {
        if (ticketType === 'VIP') {
            return Math.max(0, Math.min(vipRemaining, availableSpots, MAX_TICKETS_PER_EVENT))
        }
        return Math.max(0, Math.min(regularRemaining, availableSpots, MAX_TICKETS_PER_EVENT))
    }, [ticketType, vipRemaining, regularRemaining, availableSpots])

    // Kiểm tra trạng thái đăng ký khi mở modal
    const checkRegistrationStatus = useCallback(async () => {
        if (!token) {
            setCheckingStatus(false)
            return
        }

        try {
            const response = await fetch(`/api/registrations/check?eventId=${event.id}`, {
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            })
            
            const data = await response.json()
            
            if (data.success && data.isRegistered) {
                setExistingRegistration(data.registration)
            }
        } catch (err) {
            console.error('Error checking registration:', err)
        } finally {
            setCheckingStatus(false)
        }
    }, [event.id, token])

    useEffect(() => {
        checkRegistrationStatus()
    }, [checkRegistrationStatus])

    // Kiểm tra các điều kiện lỗi dựa trên trạng thái tự động
    useEffect(() => {
        if (getEventStatus.status === 'FINISHED') {
            setEventError('Sự kiện đã kết thúc, không thể đăng ký')
        } else if (getEventStatus.status === 'FULL') {
            setEventError('Sự kiện đã hết chỗ')
        } else if (event.status === 'cancelled') {
            setEventError('Sự kiện đã bị hủy')
        } else {
            setEventError(null)
        }
    }, [getEventStatus, event.status, availableSpots])

    useEffect(() => {
        const generatedSeats: Seat[] = []

        const vipRows = ['A', 'B']
        const seatsPerRow = Math.ceil(vipSeatCount / vipRows.length)

        vipRows.forEach((row) => {
            for (let i = 1; i <= seatsPerRow; i++) {
                if (generatedSeats.filter(s => s.type === 'VIP').length < vipSeatCount) {
                    generatedSeats.push({
                        id: `${row}${i}`,
                        row,
                        number: i,
                        type: 'VIP',
                        isAvailable: Math.random() > 0.3,
                        isSelected: false
                    })
                }
            }
        })

        const regularRows = ['C', 'D', 'E', 'F']
        const regularSeatsPerRow = Math.ceil(regularSeatCount / regularRows.length)

        regularRows.forEach((row) => {
            for (let i = 1; i <= regularSeatsPerRow; i++) {
                if (generatedSeats.filter(s => s.type === 'Regular').length < regularSeatCount) {
                    generatedSeats.push({
                        id: `${row}${i}`,
                        row,
                        number: i,
                        type: 'Regular',
                        isAvailable: Math.random() > 0.2,
                        isSelected: false
                    })
                }
            }
        })

        setSeats(generatedSeats)
    }, [vipSeatCount, regularSeatCount])

    const selectedSeats = useMemo(() => seats.filter(seat => seat.isSelected), [seats])

    useEffect(() => {
        if (maxTicketsForType <= 0) {
            setTicketQuantity(1)
            setSeats(prev => prev.map(seat => ({ ...seat, isSelected: false })))
            return
        }

        if (ticketQuantity === 0) {
            setTicketQuantity(1)
            return
        }

        if (ticketQuantity > maxTicketsForType) {
            setTicketQuantity(maxTicketsForType)
        }
    }, [ticketQuantity, maxTicketsForType])

    useEffect(() => {
        if (ticketQuantity <= 0) {
            return
        }

        const selectedCount = selectedSeats.length
        if (selectedCount <= ticketQuantity) {
            return
        }

        const selectedSeatIdsToKeep = new Set(selectedSeats.slice(0, ticketQuantity).map(seat => seat.id))
        setSeats(prev => prev.map(seat => (
            seat.isSelected && !selectedSeatIdsToKeep.has(seat.id)
                ? { ...seat, isSelected: false }
                : seat
        )))
    }, [ticketQuantity, selectedSeats])

    const handleSeatClick = (seat: Seat) => {
        if (!seat.isAvailable) return
        if (seat.type !== ticketType) {
            alert(`Ghế này thuộc loại ${seat.type}. Vui lòng chọn đúng loại vé.`)
            return
        }

        if (!seat.isSelected && selectedSeats.length >= ticketQuantity) {
            setError(`Bạn chỉ có thể chọn tối đa ${ticketQuantity} ghế cho ${ticketQuantity} vé đã chọn.`)
            return
        }

        setError(null)

        setSeats(prev => prev.map(s =>
            s.id === seat.id ? { ...s, isSelected: !s.isSelected } : s
        ))
    }

    const resetSelectionForType = (type: 'VIP' | 'Regular') => {
        setTicketType(type)
        setTicketQuantity(1)
        setError(null)
        setSeats(prev => prev.map(seat => ({ ...seat, isSelected: false })))
    }

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        setError(null)

        if (ticketQuantity < 1) {
            setError('Số lượng vé không hợp lệ')
            return
        }

        if (selectedSeats.length === 0) {
            setError('Vui lòng chọn ghế theo số lượng vé')
            return
        }

        if (selectedSeats.length !== ticketQuantity) {
            setError(`Bạn đã chọn ${selectedSeats.length} ghế. Vui lòng chọn đủ ${ticketQuantity} ghế.`)
            return
        }

        if (existingRegistration) {
            setError('Bạn đã đăng ký sự kiện này rồi')
            return
        }

        if (eventError) {
            setError(eventError)
            return
        }

        if (ticketQuantity > availableSpots) {
            setError(`Chỉ còn ${availableSpots} chỗ trống`)
            return
        }

        // Validate payment info
        if (paymentMethod === 'visa') {
            if (!cardNumber || cardNumber.replace(/\s/g, '').length !== 16) {
                setError('Vui lòng nhập số thẻ hợp lệ (16 số)')
                return
            }
            if (!cardHolder) {
                setError('Vui lòng nhập tên chủ thẻ')
                return
            }
            if (!expiryDate || !/^\d{2}\/\d{2}$/.test(expiryDate)) {
                setError('Vui lòng nhập ngày hết hạn (MM/YY)')
                return
            }
            if (!cvv || cvv.length < 3) {
                setError('Vui lòng nhập CVV hợp lệ')
                return
            }
        } else if (paymentMethod === 'bank') {
            if (!bankName) {
                setError('Vui lòng chọn ngân hàng')
                return
            }
            if (!accountNumber || accountNumber.length < 8) {
                setError('Vui lòng nhập số tài khoản hợp lệ')
                return
            }
        } else if (paymentMethod === 'momo') {
            if (!momoPhone || !/^0\d{9}$/.test(momoPhone)) {
                setError('Vui lòng nhập số điện thoại MoMo hợp lệ (10 số)')
                return
            }
        }

        setLoading(true)

        const price = ticketType === 'VIP' ? vipPrice : regularPrice
        const totalAmount = price * ticketQuantity

        // Prepare payment info
        const paymentInfo = {
            method: paymentMethod,
            ...(paymentMethod === 'visa' && {
                cardNumber: cardNumber.replace(/\s/g, '').slice(-4), // Only store last 4 digits
                cardHolder,
                expiryDate
            }),
            ...(paymentMethod === 'bank' && {
                bankName,
                accountNumber: accountNumber.slice(-4) // Only store last 4 digits
            }),
            ...(paymentMethod === 'momo' && {
                phone: momoPhone.slice(0, 4) + '***' + momoPhone.slice(-3) // Mask phone
            })
        }

        try {
            // Gọi API đăng ký
            const response = await fetch('/api/registrations', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': token ? `Bearer ${token}` : '',
                },
                body: JSON.stringify({
                    eventId: event.id,
                    ticketType,
                    quantity: ticketQuantity,
                    seats: selectedSeats.map(s => ({ row: s.row, number: s.number, id: s.id })),
                    customerName,
                    customerEmail,
                    unitPrice: price,
                    totalAmount,
                    paymentMethod,
                    paymentInfo
                }),
            })

            const result = await response.json()

            if (response.ok && result.success) {
                console.log('Registration successful:', result)

                if (onTicketPurchased) {
                    await onTicketPurchased()
                }

                onClose()
                const seatList = selectedSeats.map(s => s.id).join(', ')
                const paymentMethodName = {
                    momo: '📱 Ví MoMo',
                    visa: '💳 Visa/MasterCard',
                    bank: '🏦 Chuyển khoản ngân hàng'
                }[paymentMethod]
                
                alert(`🎉 Đăng ký thành công!\n\n` +
                    `📋 Sự kiện: ${event.name}\n` +
                    `🎫 Loại vé: ${ticketType}\n` +
                    `💺 Số ghế: ${ticketQuantity}\n` +
                    `🪑 Ghế: ${seatList}\n` +
                    `💰 Tổng tiền: $${totalAmount.toFixed(2)}\n` +
                    `💳 Thanh toán: ${paymentMethodName}\n` +
                    `📊 Trạng thái: ${result.data.paymentStatus === 'completed' ? '✅ Đã thanh toán' : '⏳ Chờ thanh toán'}\n\n` +
                    `🎟️ Mã vé: ${result.data.ticketCodes.join(', ')}`)
            } else {
                setError(result.error || 'Có lỗi xảy ra khi đăng ký')
            }
        } catch (err) {
            console.error('Error registering:', err)
            setError('Có lỗi xảy ra khi đăng ký. Vui lòng thử lại.')
        } finally {
            setLoading(false)
        }
    }

    const currentPrice = ticketType === 'VIP' ? vipPrice : regularPrice
    const totalAmount = currentPrice * ticketQuantity

    const seatsByRow = seats.reduce((acc, seat) => {
        if (!acc[seat.row]) acc[seat.row] = []
        acc[seat.row].push(seat)
        return acc
    }, {} as Record<string, Seat[]>)

    return (
        <div className="modal d-block" style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}>
            <div className="modal-dialog modal-xl modal-dialog-centered modal-dialog-scrollable">
                <div className="modal-content">
                    <div className="modal-header">
                        <div>
                            <h5 className="modal-title fw-bold">🎫 Đặt Vé - {event.name}</h5>
                            <p className="small text-muted mb-0">
                                {new Date(event.date).toLocaleDateString('vi-VI')} • {event.location}
                                <span className={`ms-2 badge bg-${getEventStatus.color}`}>
                                    {getEventStatus.icon} {getEventStatus.label}
                                </span>
                                {getEventStatus.status !== 'FULL' && getEventStatus.status !== 'FINISHED' && availableSpots > 0 && (
                                    <span className="ms-2 badge bg-success">Còn {availableSpots} chỗ</span>
                                )}
                            </p>
                        </div>
                        <button type="button" className="btn-close" onClick={onClose}></button>
                    </div>
                    <div className="modal-body">
                        {/* Loading state */}
                        {checkingStatus && (
                            <div className="text-center py-5">
                                <div className="spinner-border text-primary mb-3" role="status">
                                    <span className="visually-hidden">Loading...</span>
                                </div>
                                <p className="text-muted">Đang kiểm tra trạng thái đăng ký...</p>
                            </div>
                        )}

                        {/* Already registered */}
                        {!checkingStatus && existingRegistration && (
                            <div className="text-center py-4">
                                <div className="mb-3">
                                    <span style={{ fontSize: '4rem' }}>✅</span>
                                </div>
                                <h4 className="text-success mb-3">Bạn đã đăng ký sự kiện này!</h4>
                                <div className="card bg-success bg-opacity-10 border-success mx-auto" style={{ maxWidth: '400px' }}>
                                    <div className="card-body">
                                        <p className="mb-2">
                                            <strong>Loại vé:</strong> {existingRegistration.ticketType === 'VIP' ? '👑 VIP' : '🎫 Thường'}
                                        </p>
                                        <p className="mb-2">
                                            <strong>Số lượng:</strong> {existingRegistration.quantity} ghế
                                        </p>
                                        {existingRegistration.seats && existingRegistration.seats.length > 0 && (
                                            <p className="mb-2">
                                                <strong>Ghế:</strong> {existingRegistration.seats.map(s => s.id).join(', ')}
                                            </p>
                                        )}
                                        <p className="mb-2">
                                            <strong>Mã vé:</strong> {existingRegistration.ticketCodes.join(', ')}
                                        </p>
                                        <p className="mb-0 text-muted small">
                                            Đăng ký lúc: {new Date(existingRegistration.registeredAt).toLocaleString('vi-VN')}
                                        </p>
                                    </div>
                                </div>
                                <button onClick={onClose} className="btn btn-primary mt-4">
                                    Đóng
                                </button>
                            </div>
                        )}

                        {/* Event error (ended, cancelled, full) */}
                        {!checkingStatus && !existingRegistration && eventError && (
                            <div className="text-center py-4">
                                <div className="mb-3">
                                    <span style={{ fontSize: '4rem' }}>
                                        {availableSpots <= 0 ? '🚫' : '⚠️'}
                                    </span>
                                </div>
                                <h4 className="text-danger mb-3">{eventError}</h4>
                                
                                {/* Show capacity info when full */}
                                {availableSpots <= 0 && (
                                    <div className="card bg-danger bg-opacity-10 border-danger mx-auto mb-3" style={{ maxWidth: '300px' }}>
                                        <div className="card-body py-3">
                                            <div className="d-flex justify-content-center align-items-center gap-2">
                                                <span className="badge bg-danger fs-5 px-3 py-2">FULL</span>
                                            </div>
                                            <div className="progress mt-3" style={{ height: '10px' }}>
                                                <div className="progress-bar bg-danger" style={{ width: '100%' }}></div>
                                            </div>
                                            <p className="mb-0 mt-2 small text-muted">
                                                {event.registeredCount || event.maxAttendees}/{event.maxAttendees} người đã đăng ký
                                            </p>
                                        </div>
                                    </div>
                                )}
                                
                                <p className="text-muted">
                                    {isEventEnded && 'Sự kiện này đã diễn ra. Vui lòng chọn sự kiện khác.'}
                                    {event.status === 'cancelled' && 'Sự kiện này đã bị hủy bởi ban tổ chức.'}
                                    {availableSpots <= 0 && !isEventEnded && event.status !== 'cancelled' && 'Tất cả các vé đã được đặt hết. Vui lòng chọn sự kiện khác.'}
                                </p>
                                <button onClick={onClose} className="btn btn-secondary mt-3">
                                    Đóng
                                </button>
                            </div>
                        )}

                        {/* Registration form */}
                        {!checkingStatus && !existingRegistration && !eventError && (
                        <form onSubmit={handleSubmit}>
                            {/* Error alert */}
                            {error && (
                                <div className="alert alert-danger alert-dismissible fade show" role="alert">
                                    {error}
                                    <button type="button" className="btn-close" onClick={() => setError(null)}></button>
                                </div>
                            )}

                            <div className="row g-4">
                                <div className="col-lg-6">
                                    <div className="mb-4">
                                        <p className="fw-semibold mb-2">🎟️ Chọn Loại Vé</p>
                                        <div className="row g-2">
                                            <div className="col-6">
                                                <button
                                                    type="button"
                                                    onClick={() => !isVipSoldOut && resetSelectionForType('VIP')}
                                                    disabled={isVipSoldOut}
                                                    className={`btn w-100 text-start p-3 ${
                                                        isVipSoldOut 
                                                            ? 'btn-outline-secondary disabled'
                                                            : ticketType === 'VIP'
                                                                ? 'btn-warning'
                                                                : 'btn-outline-warning'
                                                    }`}
                                                >
                                                    <div className="d-flex justify-content-between align-items-start">
                                                        <div className="fs-5">👑</div>
                                                        {isVipSoldOut ? (
                                                            <span className="badge bg-danger">HẾT VÉ</span>
                                                        ) : vipRemaining <= 5 ? (
                                                            <span className="badge bg-warning text-dark">Còn {vipRemaining}</span>
                                                        ) : (
                                                            <span className="badge bg-success">Còn {vipRemaining}</span>
                                                        )}
                                                    </div>
                                                    <p className="small fw-semibold mb-0 mt-1">VIP</p>
                                                    <p className="h5 fw-bold mb-0">${vipPrice}</p>
                                                    <small className="text-muted">Giới hạn: {vipSeatCount} vé</small>
                                                </button>
                                            </div>

                                            <div className="col-6">
                                                <button
                                                    type="button"
                                                    onClick={() => !isRegularSoldOut && resetSelectionForType('Regular')}
                                                    disabled={isRegularSoldOut}
                                                    className={`btn w-100 text-start p-3 ${
                                                        isRegularSoldOut
                                                            ? 'btn-outline-secondary disabled'
                                                            : ticketType === 'Regular'
                                                                ? 'btn-primary'
                                                                : 'btn-outline-primary'
                                                    }`}
                                                >
                                                    <div className="d-flex justify-content-between align-items-start">
                                                        <div className="fs-5">🎫</div>
                                                        {isRegularSoldOut ? (
                                                            <span className="badge bg-danger">HẾT VÉ</span>
                                                        ) : regularRemaining <= 10 ? (
                                                            <span className="badge bg-warning text-dark">Còn {regularRemaining}</span>
                                                        ) : (
                                                            <span className="badge bg-success">Còn {regularRemaining}</span>
                                                        )}
                                                    </div>
                                                    <p className="small fw-semibold mb-0 mt-1">Thường</p>
                                                    <p className="h5 fw-bold mb-0">${regularPrice}</p>
                                                    <small className="text-muted">Còn: {regularSeatCount} vé</small>
                                                </button>
                                            </div>
                                        </div>
                                        
                                        {/* Cảnh báo VIP giới hạn */}
                                        {ticketType === 'VIP' && !isVipSoldOut && vipRemaining <= 5 && (
                                            <div className="alert alert-warning mt-2 py-2 small mb-0">
                                                <strong>⚠️ Chú ý:</strong> Chỉ còn <strong>{vipRemaining}</strong> vé VIP! Đặt ngay kẻo hết.
                                            </div>
                                        )}

                                        <div className="mt-3">
                                            <label className="form-label fw-medium">🔢 Số lượng vé</label>
                                            <select
                                                className="form-select"
                                                value={ticketQuantity}
                                                onChange={(e) => {
                                                    setTicketQuantity(Number(e.target.value))
                                                    setError(null)
                                                }}
                                                disabled={maxTicketsForType <= 0}
                                            >
                                                {Array.from({ length: Math.max(maxTicketsForType, 1) }, (_, index) => index + 1).map(value => (
                                                    <option key={value} value={value}>
                                                        {value} vé
                                                    </option>
                                                ))}
                                            </select>
                                            <small className="text-muted">
                                                Chọn {ticketQuantity} vé thì cần chọn đúng {ticketQuantity} ghế tương ứng.
                                            </small>
                                            <div className="alert alert-info mt-2 py-2 small mb-0">
                                                <strong>📋 Giới hạn:</strong> Tối đa <strong>5 vé</strong> trên mỗi sự kiện (để tránh mua quá nhiều vé).
                                            </div>
                                        </div>
                                    </div>

                                    <div>
                                        <p className="fw-semibold mb-2">🪑 Chọn Ghế Ngồi</p>
                                        <div className="bg-dark text-white text-center py-2 rounded-top small fw-semibold">
                                            🎭 SÂN KHẤU
                                        </div>

                                        <div className="border rounded-bottom bg-light p-3">
                                            {Object.entries(seatsByRow).map(([row, rowSeats]) => (
                                                <div key={row} className="d-flex align-items-center gap-2 mb-2">
                                                    <span className={`small fw-bold ${['A', 'B'].includes(row) ? 'text-warning' : 'text-primary'}`}
                                                          style={{ width: '20px' }}>
                                                        {row}
                                                    </span>

                                                    <div className="d-flex flex-wrap gap-1">
                                                        {rowSeats.map(seat => {
                                                            let btnClass = 'btn btn-sm '
                                                            if (!seat.isAvailable) {
                                                                btnClass += 'btn-secondary disabled'
                                                            } else if (seat.isSelected) {
                                                                btnClass += seat.type === 'VIP' ? 'btn-warning' : 'btn-primary'
                                                            } else {
                                                                btnClass += seat.type === 'VIP' ? 'btn-outline-warning' : 'btn-outline-primary'
                                                            }

                                                            return (
                                                                <button
                                                                    key={seat.id}
                                                                    type="button"
                                                                    onClick={() => handleSeatClick(seat)}
                                                                    disabled={!seat.isAvailable}
                                                                    className={btnClass}
                                                                    style={{ width: '32px', height: '32px', padding: '0', fontSize: '11px' }}
                                                                >
                                                                    {seat.number}
                                                                </button>
                                                            )
                                                        })}
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                </div>

                                <div className="col-lg-6">
                                    {selectedSeats.length > 0 && (
                                        <div className={`alert ${ticketType === 'VIP' ? 'alert-warning' : 'alert-primary'} mb-3`}>
                                            <p className="fw-semibold mb-2">Ghế đã chọn ({selectedSeats.length}/{ticketQuantity})</p>
                                            <div className="d-flex flex-wrap gap-2">
                                                {selectedSeats.map(seat => (
                                                    <span key={seat.id} className="badge bg-dark">
                                                        {seat.id}
                                                    </span>
                                                ))}
                                            </div>
                                        </div>
                                    )}

                                    <div className="mb-3">
                                        <label className="form-label fw-medium">👤 Họ và tên *</label>
                                        <input
                                            type="text"
                                            value={customerName}
                                            onChange={(e) => setCustomerName(e.target.value)}
                                            required
                                            placeholder="Nhập họ và tên"
                                            className="form-control"
                                        />
                                    </div>

                                    <div className="mb-3">
                                        <label className="form-label fw-medium">📧 Email *</label>
                                        <input
                                            type="email"
                                            value={customerEmail}
                                            onChange={(e) => setCustomerEmail(e.target.value)}
                                            required
                                            placeholder="example@email.com"
                                            className="form-control"
                                        />
                                    </div>

                                    <div className="card bg-info bg-opacity-10 border-info mb-4">
                                        <div className="card-body">
                                            <h6 className="card-title text-info fw-semibold">💳 Chi tiết thanh toán</h6>
                                            <div className="small">
                                                <div className="d-flex justify-content-between mb-1">
                                                    <span>Loại vé</span>
                                                    <span className="fw-semibold">{ticketType === 'VIP' ? '👑 VIP' : '🎫 Thường'}</span>
                                                </div>
                                                <div className="d-flex justify-content-between mb-1">
                                                    <span>Đơn giá</span>
                                                    <span>${currentPrice}</span>
                                                </div>
                                                <div className="d-flex justify-content-between mb-1">
                                                    <span>Số lượng</span>
                                                    <span>{ticketQuantity} vé</span>
                                                </div>
                                                <hr className="my-2" />
                                                <div className="d-flex justify-content-between fw-bold fs-6">
                                                    <span>Tổng tiền</span>
                                                    <span>${totalAmount.toFixed(2)}</span>
                                                </div>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Payment Method Selection */}
                                    <div className="card border-primary mb-4">
                                        <div className="card-header bg-primary text-white">
                                            <h6 className="mb-0">💰 Phương thức thanh toán</h6>
                                        </div>
                                        <div className="card-body">
                                            {/* Payment Options */}
                                            <div className="row g-2 mb-3">
                                                <div className="col-4">
                                                    <button
                                                        type="button"
                                                        onClick={() => setPaymentMethod('momo')}
                                                        className={`btn w-100 p-2 ${paymentMethod === 'momo' ? 'btn-danger' : 'btn-outline-danger'}`}
                                                    >
                                                        <div className="text-center">
                                                            <span style={{ fontSize: '1.5rem' }}>📱</span>
                                                            <p className="small mb-0 mt-1 fw-semibold">MoMo</p>
                                                        </div>
                                                    </button>
                                                </div>
                                                <div className="col-4">
                                                    <button
                                                        type="button"
                                                        onClick={() => setPaymentMethod('visa')}
                                                        className={`btn w-100 p-2 ${paymentMethod === 'visa' ? 'btn-primary' : 'btn-outline-primary'}`}
                                                    >
                                                        <div className="text-center">
                                                            <span style={{ fontSize: '1.5rem' }}>💳</span>
                                                            <p className="small mb-0 mt-1 fw-semibold">Visa/MC</p>
                                                        </div>
                                                    </button>
                                                </div>
                                                <div className="col-4">
                                                    <button
                                                        type="button"
                                                        onClick={() => setPaymentMethod('bank')}
                                                        className={`btn w-100 p-2 ${paymentMethod === 'bank' ? 'btn-success' : 'btn-outline-success'}`}
                                                    >
                                                        <div className="text-center">
                                                            <span style={{ fontSize: '1.5rem' }}>🏦</span>
                                                            <p className="small mb-0 mt-1 fw-semibold">Ngân hàng</p>
                                                        </div>
                                                    </button>
                                                </div>
                                            </div>

                                            {/* MoMo Payment Form */}
                                            {paymentMethod === 'momo' && (
                                                <div className="bg-light p-3 rounded">
                                                    <div className="text-center mb-3">
                                                        <Image 
                                                            src="https://upload.wikimedia.org/wikipedia/vi/f/fe/MoMo_Logo.png" 
                                                            alt="MoMo" 
                                                            width={80}
                                                            height={40}
                                                            style={{ height: '40px', width: 'auto' }}
                                                            unoptimized
                                                        />
                                                    </div>
                                                    <div className="mb-3">
                                                        <label className="form-label small fw-medium">📱 Số điện thoại MoMo *</label>
                                                        <input
                                                            type="tel"
                                                            value={momoPhone}
                                                            onChange={(e) => setMomoPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                                                            placeholder="0912345678"
                                                            className="form-control"
                                                            required
                                                        />
                                                        <small className="text-muted">Nhập số điện thoại đã đăng ký MoMo</small>
                                                    </div>
                                                    <div className="alert alert-info small mb-0 py-2">
                                                        <strong>Hướng dẫn:</strong> Sau khi đặt vé, bạn sẽ nhận được thông báo thanh toán trên app MoMo. Vé sẽ được xác nhận sau khi thanh toán thành công.
                                                    </div>
                                                </div>
                                            )}

                                            {/* Visa/MasterCard Payment Form */}
                                            {paymentMethod === 'visa' && (
                                                <div className="bg-light p-3 rounded">
                                                    <div className="d-flex justify-content-center gap-2 mb-3">
                                                        <Image src="https://upload.wikimedia.org/wikipedia/commons/5/5e/Visa_Inc._logo.svg" alt="Visa" width={48} height={24} style={{ height: '24px', width: 'auto' }} unoptimized />
                                                        <Image src="https://upload.wikimedia.org/wikipedia/commons/2/2a/Mastercard-logo.svg" alt="Mastercard" width={40} height={24} style={{ height: '24px', width: 'auto' }} unoptimized />
                                                    </div>
                                                    <div className="mb-3">
                                                        <label className="form-label small fw-medium">💳 Số thẻ *</label>
                                                        <input
                                                            type="text"
                                                            value={cardNumber}
                                                            onChange={(e) => {
                                                                const value = e.target.value.replace(/\D/g, '').slice(0, 16)
                                                                const formatted = value.replace(/(\d{4})(?=\d)/g, '$1 ')
                                                                setCardNumber(formatted)
                                                            }}
                                                            placeholder="1234 5678 9012 3456"
                                                            className="form-control"
                                                            required
                                                        />
                                                    </div>
                                                    <div className="mb-3">
                                                        <label className="form-label small fw-medium">👤 Tên chủ thẻ *</label>
                                                        <input
                                                            type="text"
                                                            value={cardHolder}
                                                            onChange={(e) => setCardHolder(e.target.value.toUpperCase())}
                                                            placeholder="NGUYEN VAN A"
                                                            className="form-control"
                                                            required
                                                        />
                                                    </div>
                                                    <div className="row g-2">
                                                        <div className="col-6">
                                                            <label className="form-label small fw-medium">📅 Ngày hết hạn *</label>
                                                            <input
                                                                type="text"
                                                                value={expiryDate}
                                                                onChange={(e) => {
                                                                    let value = e.target.value.replace(/\D/g, '').slice(0, 4)
                                                                    if (value.length >= 2) {
                                                                        value = value.slice(0, 2) + '/' + value.slice(2)
                                                                    }
                                                                    setExpiryDate(value)
                                                                }}
                                                                placeholder="MM/YY"
                                                                className="form-control"
                                                                required
                                                            />
                                                        </div>
                                                        <div className="col-6">
                                                            <label className="form-label small fw-medium">🔒 CVV *</label>
                                                            <input
                                                                type="password"
                                                                value={cvv}
                                                                onChange={(e) => setCvv(e.target.value.replace(/\D/g, '').slice(0, 4))}
                                                                placeholder="***"
                                                                className="form-control"
                                                                maxLength={4}
                                                                required
                                                            />
                                                        </div>
                                                    </div>
                                                    <div className="alert alert-warning small mt-3 mb-0 py-2">
                                                        <strong>🔐 Bảo mật:</strong> Thông tin thẻ của bạn được mã hóa và bảo mật an toàn.
                                                    </div>
                                                </div>
                                            )}

                                            {/* Bank Transfer Payment Form */}
                                            {paymentMethod === 'bank' && (
                                                <div className="bg-light p-3 rounded">
                                                    <div className="mb-3">
                                                        <label className="form-label small fw-medium">🏦 Chọn ngân hàng *</label>
                                                        <select
                                                            value={bankName}
                                                            onChange={(e) => setBankName(e.target.value)}
                                                            className="form-select"
                                                            required
                                                        >
                                                            <option value="">-- Chọn ngân hàng --</option>
                                                            <option value="VCB">Vietcombank (VCB)</option>
                                                            <option value="TCB">Techcombank (TCB)</option>
                                                            <option value="MB">MB Bank</option>
                                                            <option value="VPB">VPBank</option>
                                                            <option value="ACB">ACB</option>
                                                            <option value="TPB">TPBank</option>
                                                            <option value="BIDV">BIDV</option>
                                                            <option value="VTB">Vietinbank</option>
                                                            <option value="AGR">Agribank</option>
                                                            <option value="SHB">SHB</option>
                                                            <option value="SCB">SCB</option>
                                                            <option value="OCB">OCB</option>
                                                        </select>
                                                    </div>
                                                    <div className="mb-3">
                                                        <label className="form-label small fw-medium">🔢 Số tài khoản *</label>
                                                        <input
                                                            type="text"
                                                            value={accountNumber}
                                                            onChange={(e) => setAccountNumber(e.target.value.replace(/\D/g, '').slice(0, 20))}
                                                            placeholder="Nhập số tài khoản"
                                                            className="form-control"
                                                            required
                                                        />
                                                    </div>
                                                    <div className="alert alert-success small mb-0 py-2">
                                                        <strong>Thông tin chuyển khoản:</strong>
                                                        <br />STK: <strong>1234567890</strong>
                                                        <br />Ngân hàng: <strong>Vietcombank</strong>
                                                        <br />Chủ TK: <strong>CONG TY EVENT VN</strong>
                                                        <br />Nội dung: <strong>TICKET {event.id} {customerEmail}</strong>
                                                    </div>
                                                </div>
                                            )}
                                        </div>
                                    </div>

                                    <div className="d-flex gap-2">
                                        <button
                                            type="button"
                                            onClick={onClose}
                                            className="btn btn-outline-secondary flex-fill"
                                        >
                                            Hủy
                                        </button>
                                        <button
                                            type="submit"
                                            disabled={loading || selectedSeats.length !== ticketQuantity || ticketQuantity < 1}
                                            className="btn btn-primary flex-fill"
                                            style={{ flex: 2 }}
                                        >
                                            {loading ? (
                                                <>
                                                    <span className="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>
                                                    Đang xử lý...
                                                </>
                                            ) : selectedSeats.length !== ticketQuantity ? `Chọn đủ ${ticketQuantity} ghế` : `Đặt ${ticketQuantity} vé - $${totalAmount.toFixed(2)}`}
                                        </button>
                                    </div>
                                </div>
                            </div>
                        </form>
                        )}
                    </div>
                </div>
            </div>
        </div>
    )
}