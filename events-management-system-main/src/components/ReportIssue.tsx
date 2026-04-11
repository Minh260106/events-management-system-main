'use client';

import React, { useState } from 'react';
import { useAuth } from './lib/auth/useAuth';

export default function ReportIssue() {
    const { user } = useAuth();
    const [isOpen, setIsOpen] = useState(false);
    const [isHovered, setIsHovered] = useState(false);
    const [formData, setFormData] = useState({
        name: '',
        email: '',
        issueType: 'booking',
        description: ''
    });
    const [loading, setLoading] = useState(false);
    const [submitted, setSubmitted] = useState(false);

    if (!user || user.role !== 'user') {
        return null;
    }

    const issueTypes = [
        { value: 'booking', label: 'Vấn đề đặt vé' },
        { value: 'payment', label: 'Vấn đề thanh toán' },
        { value: 'event', label: 'Thông tin sự kiện sai' },
        { value: 'account', label: 'Vấn đề tài khoản' },
        { value: 'technical', label: 'Lỗi kỹ thuật' },
        { value: 'other', label: 'Khác' }
    ];

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
        setFormData(prev => ({
            ...prev,
            [e.target.name]: e.target.value
        }));
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);

        try {
            const response = await fetch('/api/reports', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(formData),
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.error || 'Gửi báo cáo thất bại');
            }

            setSubmitted(true);

            setTimeout(() => {
                setSubmitted(false);
                setIsOpen(false);
                setFormData({
                    name: '',
                    email: '',
                    issueType: 'booking',
                    description: ''
                });
            }, 3000);
        } catch (error: any) {
            alert(error.message || 'Gửi báo cáo thất bại');
        } finally {
            setLoading(false);
        }
    };

    return (
        <>
            <button
                onClick={() => setIsOpen(true)}
                className="btn btn-danger rounded-circle shadow-lg d-flex align-items-center justify-content-center"
                style={{
                    position: 'fixed',
                    bottom: '24px',
                    right: '24px',
                    width: '60px',
                    height: '60px',
                    zIndex: 99999,
                    fontSize: '24px',
                    border: 'none',
                    transition: 'transform 0.2s, box-shadow 0.2s'
                }}
                onMouseEnter={(e) => {
                    setIsHovered(true);
                    e.currentTarget.style.transform = 'scale(1.1)';
                    e.currentTarget.style.boxShadow = '0 6px 20px rgba(220, 53, 69, 0.4)';
                }}
                onMouseLeave={(e) => {
                    setIsHovered(false);
                    e.currentTarget.style.transform = 'scale(1)';
                    e.currentTarget.style.boxShadow = '0 4px 15px rgba(0, 0, 0, 0.2)';
                }}
                title="Báo cáo vấn đề"
            >
                ⚠️
            </button>

            <div
                className="btn btn-dark text-white ps-3 pe-3 pt-2 pb-2 rounded shadow"
                style={{
                    position: 'fixed',
                    bottom: '98px',
                    right: '24px',
                    zIndex: 99998,
                    fontSize: '12px',
                    whiteSpace: 'nowrap',
                    opacity: isHovered && !isOpen ? 1 : 0,
                    pointerEvents: 'none',
                    transition: 'opacity 0.2s'
                }}
            >
                Gặp vấn đề? Báo cáo ngay!
            </div>

            {isOpen && (
                <div
                    className="modal-backdrop fade show"
                    style={{ zIndex: 1055 }}
                    onClick={() => setIsOpen(false)}
                />
            )}

            <div
                className={`modal fade ${isOpen ? 'show d-block' : ''}`}
                style={{ zIndex: 1060 }}
                tabIndex={-1}
            >
                <div className="modal-dialog modal-dialog-centered">
                    <div className="modal-content border-0 shadow-lg">
                        <div className="modal-header bg-danger text-white border-0">
                            <h5 className="modal-title d-flex align-items-center gap-2">
                                <span>⚠️</span>
                                Báo Cáo Vấn Đề
                            </h5>
                            <button
                                type="button"
                                className="btn-close btn-close-white"
                                onClick={() => setIsOpen(false)}
                            />
                        </div>

                        {submitted ? (
                            <div className="modal-body text-center py-5">
                                <div className="mb-3" style={{ fontSize: '48px' }}>✅</div>
                                <h5 className="text-success mb-2">Đã gửi báo cáo!</h5>
                                <p className="text-muted">
                                    Cảm ơn bạn đã phản hồi. Chúng tôi sẽ xem xét và liên hệ lại trong thời gian sớm nhất.
                                </p>
                            </div>
                        ) : (
                            <form onSubmit={handleSubmit}>
                                <div className="modal-body">
                                    <p className="text-muted small mb-4">
                                        Nếu bạn gặp bất kỳ vấn đề nào khi sử dụng dịch vụ, vui lòng mô tả chi tiết để chúng tôi hỗ trợ bạn tốt nhất.
                                    </p>

                                    <div className="mb-3">
                                        <label className="form-label fw-medium">
                                            Họ và tên <span className="text-danger">*</span>
                                        </label>
                                        <input
                                            type="text"
                                            name="name"
                                            value={formData.name}
                                            onChange={handleChange}
                                            required
                                            className="form-control"
                                            placeholder="Nhập họ và tên của bạn"
                                        />
                                    </div>

                                    <div className="mb-3">
                                        <label className="form-label fw-medium">
                                            Email <span className="text-danger">*</span>
                                        </label>
                                        <input
                                            type="email"
                                            name="email"
                                            value={formData.email}
                                            onChange={handleChange}
                                            required
                                            className="form-control"
                                            placeholder="Nhập email để chúng tôi liên hệ lại"
                                        />
                                    </div>

                                    <div className="mb-3">
                                        <label className="form-label fw-medium">
                                            Loại vấn đề <span className="text-danger">*</span>
                                        </label>
                                        <select
                                            name="issueType"
                                            value={formData.issueType}
                                            onChange={handleChange}
                                            required
                                            className="form-select"
                                        >
                                            {issueTypes.map(type => (
                                                <option key={type.value} value={type.value}>
                                                    {type.label}
                                                </option>
                                            ))}
                                        </select>
                                    </div>

                                    <div className="mb-3">
                                        <label className="form-label fw-medium">
                                            Mô tả chi tiết <span className="text-danger">*</span>
                                        </label>
                                        <textarea
                                            name="description"
                                            value={formData.description}
                                            onChange={handleChange}
                                            required
                                            className="form-control"
                                            rows={4}
                                            placeholder="Vui lòng mô tả chi tiết vấn đề bạn gặp phải (ví dụ: mã vé, tên sự kiện, thời gian xảy ra lỗi...)"
                                        />
                                    </div>

                                    <div className="alert alert-info small mb-0">
                                        <strong>💡 Lưu ý:</strong> Vui lòng cung cấp đầy đủ thông tin để chúng tôi có thể hỗ trợ bạn nhanh chóng và hiệu quả nhất.
                                    </div>
                                </div>

                                <div className="modal-footer border-0">
                                    <button
                                        type="button"
                                        className="btn btn-secondary"
                                        onClick={() => setIsOpen(false)}
                                    >
                                        Hủy
                                    </button>
                                    <button
                                        type="submit"
                                        className="btn btn-danger d-flex align-items-center gap-2"
                                        disabled={loading}
                                    >
                                        {loading ? (
                                            <>
                                                <span className="spinner-border spinner-border-sm" />
                                                Đang gửi...
                                            </>
                                        ) : (
                                            <>
                                                <span>📤</span>
                                                Gửi báo cáo
                                            </>
                                        )}
                                    </button>
                                </div>
                            </form>
                        )}
                    </div>
                </div>
            </div>
        </>
    );
}
