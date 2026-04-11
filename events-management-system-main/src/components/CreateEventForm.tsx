'use client'
import { useState } from 'react'
import { useAuth } from '@/components/lib/auth/useAuth'

interface CreateEventFormProps {
    onEventCreated: () => Promise<void>
}

interface EventFormData {
    name: string
    date: string
    location: string
    description: string
    category: string
    ticketPrice: number
    vipTicketPrice: number
    maxAttendees: number
    vipSeats: number
}

const initialForm: EventFormData = {
    name: '',
    date: '',
    location: '',
    description: '',
    category: '',
    ticketPrice: 0,
    vipTicketPrice: 0,
    maxAttendees: 0,
    vipSeats: 0
}

export default function CreateEventForm({ onEventCreated }: CreateEventFormProps) {
    const { token } = useAuth()
    const [formData, setFormData] = useState<EventFormData>(initialForm)
    const [loading, setLoading] = useState(false)
    const [message, setMessage] = useState('')
    const minDateTimeLocal = new Date(Date.now() - new Date().getTimezoneOffset() * 60000)
        .toISOString()
        .slice(0, 16)

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
        const { name, value } = e.target
        setFormData(prev => ({
            ...prev,
            [name]: ['ticketPrice', 'vipTicketPrice', 'maxAttendees', 'vipSeats'].includes(name) ? Number(value) : value
        }))
    }

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        setLoading(true)
        setMessage('')

        try {
            const response = await fetch('/api/events', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': token ? `Bearer ${token}` : '',
                },
                body: JSON.stringify(formData),
            })

            const result = await response.json()

            if (result.success) {
                setMessage('Tạo sự kiện thành công!')
                setFormData(initialForm)
                await onEventCreated()
            } else {
                setMessage('Lỗi: ' + result.error)
            }
        } catch (error) {
            console.error('Error creating event:', error)
            setMessage('Lỗi khi tạo sự kiện')
        } finally {
            setLoading(false)
        }
    }

    const suggestedVipSeats = formData.vipSeats || Math.floor(formData.maxAttendees * 0.2)
    const regularSeats = Math.max(formData.maxAttendees - suggestedVipSeats, 0)

    return (
        <div className="card shadow-sm mb-4">
            <div className="card-body p-4">
                <h2 className="card-title h4 fw-bold mb-4">Tạo Sự Kiện Mới</h2>

                {message && (
                    <div className={`alert ${
                        message.includes('thành công') ? 'alert-success' : 'alert-danger'
                    } mb-4`}>
                        {message}
                    </div>
                )}

                <form onSubmit={handleSubmit}>
                    <div className="row g-3 mb-3">
                        <div className="col-md-6">
                            <label className="form-label fw-medium">Tên sự kiện *</label>
                            <input
                                type="text"
                                name="name"
                                value={formData.name}
                                onChange={handleChange}
                                required
                                className="form-control"
                            />
                        </div>

                        <div className="col-md-6">
                            <label className="form-label fw-medium">Ngày diễn ra *</label>
                            <input
                                type="datetime-local"
                                name="date"
                                value={formData.date}
                                onChange={handleChange}
                                required
                                min={minDateTimeLocal}
                                className="form-control"
                            />
                        </div>
                    </div>

                    <div className="mb-3">
                        <label className="form-label fw-medium">Địa điểm *</label>
                        <input
                            type="text"
                            name="location"
                            value={formData.location}
                            onChange={handleChange}
                            required
                            className="form-control"
                        />
                    </div>

                    <div className="mb-3">
                        <label className="form-label fw-medium">Mô tả</label>
                        <textarea
                            name="description"
                            value={formData.description}
                            onChange={handleChange}
                            rows={3}
                            className="form-control"
                        />
                    </div>

                    <div className="row g-3 mb-3">
                        <div className="col-md-4">
                            <label className="form-label fw-medium">Danh mục *</label>
                            <select
                                name="category"
                                value={formData.category}
                                onChange={handleChange}
                                required
                                className="form-select"
                            >
                                <option value="">Chọn danh mục</option>
                                <option value="Music">Âm nhạc</option>
                                <option value="Sports">Thể thao</option>
                                <option value="Technology">Công nghệ</option>
                                <option value="Business">Kinh doanh</option>
                                <option value="Education">Giáo dục</option>
                                <option value="Art">Nghệ thuật</option>
                                <option value="Food">Ẩm thực</option>
                                <option value="Other">Khác</option>
                            </select>
                        </div>
                    </div>

                    <div className="card bg-light border-primary mb-3">
                        <div className="card-body">
                            <h6 className="card-title text-primary fw-semibold mb-3">🎫 Cấu hình vé & chỗ ngồi</h6>
                            <div className="row g-3">
                                <div className="col-md-6">
                                    <label className="form-label fw-medium">Giá vé Thường ($) *</label>
                                    <input
                                        type="number"
                                        name="ticketPrice"
                                        value={formData.ticketPrice}
                                        onChange={handleChange}
                                        required
                                        min="0"
                                        step="0.01"
                                        className="form-control"
                                    />
                                </div>

                                <div className="col-md-6">
                                    <label className="form-label fw-medium">Giá vé VIP ($) *</label>
                                    <input
                                        type="number"
                                        name="vipTicketPrice"
                                        value={formData.vipTicketPrice}
                                        onChange={handleChange}
                                        required
                                        min="0"
                                        step="0.01"
                                        className="form-control"
                                    />
                                </div>

                                <div className="col-md-6">
                                    <label className="form-label fw-medium">Tổng số ghế *</label>
                                    <input
                                        type="number"
                                        name="maxAttendees"
                                        value={formData.maxAttendees}
                                        onChange={handleChange}
                                        required
                                        min="1"
                                        className="form-control"
                                    />
                                </div>

                                <div className="col-md-6">
                                    <label className="form-label fw-medium">
                                        Số ghế VIP * 
                                        <span className="text-warning ms-1 small">(giới hạn)</span>
                                    </label>
                                    <input
                                        type="number"
                                        name="vipSeats"
                                        value={formData.vipSeats}
                                        onChange={handleChange}
                                        required
                                        min="0"
                                        max={formData.maxAttendees}
                                        className="form-control"
                                    />
                                    <small className="text-muted">
                                        VIP nên chiếm ~10-20% tổng số ghế
                                    </small>
                                </div>
                            </div>

                            {formData.maxAttendees > 0 && (
                                <div className="alert alert-light mt-3 mb-0">
                                    <div className="d-flex flex-wrap justify-content-between align-items-center">
                                        <span className="fw-semibold">📊 Tổng quan:</span>
                                        <div>
                                            <span className="badge bg-warning text-dark me-2">
                                                👑 VIP: {suggestedVipSeats} ghế ({Math.round(suggestedVipSeats / formData.maxAttendees * 100)}%)
                                            </span>
                                            <span className="badge bg-primary">
                                                🎫 Thường: {regularSeats} ghế ({Math.round(regularSeats / formData.maxAttendees * 100)}%)
                                            </span>
                                        </div>
                                    </div>
                                    {suggestedVipSeats > formData.maxAttendees * 0.3 && (
                                        <div className="text-warning small mt-2">
                                            ⚠️ Số ghế VIP khá cao ({Math.round(suggestedVipSeats / formData.maxAttendees * 100)}%). Khuyến nghị nên dưới 30%.
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>
                    </div>

                    <div className="d-flex flex-wrap justify-content-end gap-2 border-top pt-4">
                        <button
                            type="button"
                            onClick={() => setFormData(initialForm)}
                            className="btn btn-outline-secondary"
                        >
                            Đặt lại
                        </button>
                        <button
                            type="submit"
                            disabled={loading}
                            className="btn btn-primary"
                        >
                            {loading ? (
                                <>
                                    <span className="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>
                                    Đang tạo...
                                </>
                            ) : 'Tạo Sự Kiện'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    )
}