'use client';

import { useState, useEffect, useCallback } from 'react';
import AdminRoute from '@/components/auth/AdminRoute';
import { useAuth } from '@/components/lib/auth/useAuth';

interface Report {
    id: string;
    name: string;
    email: string;
    issueType: string;
    description: string;
    status: 'pending' | 'in-progress' | 'resolved';
    adminNotes: string;
    createdAt: string;
    updatedAt: string;
}

interface Stats {
    pending: number;
    inProgress: number;
    resolved: number;
    total: number;
}

const issueTypeLabels: { [key: string]: string } = {
    'booking': 'Vấn đề đặt vé',
    'payment': 'Vấn đề thanh toán',
    'event': 'Thông tin sự kiện sai',
    'account': 'Vấn đề tài khoản',
    'technical': 'Lỗi kỹ thuật',
    'other': 'Khác'
};

const statusLabels: { [key: string]: { label: string; class: string } } = {
    'pending': { label: 'Chờ xử lý', class: 'bg-warning text-dark' },
    'in-progress': { label: 'Đang xử lý', class: 'bg-primary' },
    'resolved': { label: 'Đã giải quyết', class: 'bg-success' }
};

export default function AdminReportsPage() {
    const { token } = useAuth();
    const [reports, setReports] = useState<Report[]>([]);
    const [stats, setStats] = useState<Stats>({ pending: 0, inProgress: 0, resolved: 0, total: 0 });
    const [loading, setLoading] = useState(true);
    const [filter, setFilter] = useState('all');
    const [selectedReport, setSelectedReport] = useState<Report | null>(null);
    const [adminNotes, setAdminNotes] = useState('');
    const [updating, setUpdating] = useState(false);

    const fetchReports = useCallback(async () => {
        if (!token) return;

        try {
            setLoading(true);
            const response = await fetch(`/api/reports?status=${filter}`, {
                headers: {
                    'Authorization': `Bearer ${token}`,
                },
            });

            const data = await response.json();

            if (data.success) {
                setReports(data.data);
                setStats(data.stats);
            }
        } catch (error) {
            console.error('Error fetching reports:', error);
        } finally {
            setLoading(false);
        }
    }, [token, filter]);

    useEffect(() => {
        fetchReports();
    }, [fetchReports]);

    const handleUpdateStatus = async (reportId: string, newStatus: string) => {
        if (!token) return;

        try {
            setUpdating(true);
            const response = await fetch(`/api/reports/${reportId}`, {
                method: 'PUT',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    status: newStatus,
                    adminNotes: adminNotes
                }),
            });

            const data = await response.json();

            if (data.success) {
                fetchReports();
                setSelectedReport(null);
                setAdminNotes('');
            } else {
                alert(data.error || 'Cập nhật thất bại');
            }
        } catch (error) {
            console.error('Error updating report:', error);
            alert('Cập nhật thất bại');
        } finally {
            setUpdating(false);
        }
    };

    const handleDeleteReport = async (reportId: string) => {
        if (!token) return;
        if (!confirm('Bạn có chắc muốn xóa báo cáo này?')) return;

        try {
            const response = await fetch(`/api/reports/${reportId}`, {
                method: 'DELETE',
                headers: {
                    'Authorization': `Bearer ${token}`,
                },
            });

            const data = await response.json();

            if (data.success) {
                fetchReports();
            } else {
                alert(data.error || 'Xóa thất bại');
            }
        } catch (error) {
            console.error('Error deleting report:', error);
            alert('Xóa thất bại');
        }
    };

    const formatDate = (dateString: string) => {
        return new Date(dateString).toLocaleString('vi-VN', {
            day: '2-digit',
            month: '2-digit',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    };

    return (
        <AdminRoute>
            <div className="container py-4">
                <div className="d-flex justify-content-between align-items-center mb-4">
                    <h2 className="mb-0">
                        <span className="me-2">📋</span>
                        Quản lý báo cáo từ người dùng
                    </h2>
                    <a href="/admin" className="btn btn-outline-secondary">
                        ← Quay lại Dashboard
                    </a>
                </div>

                {/* Stats Cards */}
                <div className="row mb-4">
                    <div className="col-md-3">
                        <div className="card bg-warning text-dark h-100">
                            <div className="card-body text-center">
                                <h3 className="mb-0">{stats.pending}</h3>
                                <small>Chờ xử lý</small>
                            </div>
                        </div>
                    </div>
                    <div className="col-md-3">
                        <div className="card bg-primary text-white h-100">
                            <div className="card-body text-center">
                                <h3 className="mb-0">{stats.inProgress}</h3>
                                <small>Đang xử lý</small>
                            </div>
                        </div>
                    </div>
                    <div className="col-md-3">
                        <div className="card bg-success text-white h-100">
                            <div className="card-body text-center">
                                <h3 className="mb-0">{stats.resolved}</h3>
                                <small>Đã giải quyết</small>
                            </div>
                        </div>
                    </div>
                    <div className="col-md-3">
                        <div className="card bg-secondary text-white h-100">
                            <div className="card-body text-center">
                                <h3 className="mb-0">{stats.total}</h3>
                                <small>Tổng cộng</small>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Filters */}
                <div className="card mb-4">
                    <div className="card-body">
                        <div className="d-flex gap-2 flex-wrap">
                            <button
                                className={`btn ${filter === 'all' ? 'btn-dark' : 'btn-outline-dark'}`}
                                onClick={() => setFilter('all')}
                            >
                                Tất cả ({stats.total})
                            </button>
                            <button
                                className={`btn ${filter === 'pending' ? 'btn-warning' : 'btn-outline-warning'}`}
                                onClick={() => setFilter('pending')}
                            >
                                Chờ xử lý ({stats.pending})
                            </button>
                            <button
                                className={`btn ${filter === 'in-progress' ? 'btn-primary' : 'btn-outline-primary'}`}
                                onClick={() => setFilter('in-progress')}
                            >
                                Đang xử lý ({stats.inProgress})
                            </button>
                            <button
                                className={`btn ${filter === 'resolved' ? 'btn-success' : 'btn-outline-success'}`}
                                onClick={() => setFilter('resolved')}
                            >
                                Đã giải quyết ({stats.resolved})
                            </button>
                        </div>
                    </div>
                </div>

                {/* Reports List */}
                {loading ? (
                    <div className="text-center py-5">
                        <div className="spinner-border text-primary" role="status">
                            <span className="visually-hidden">Loading...</span>
                        </div>
                    </div>
                ) : reports.length === 0 ? (
                    <div className="alert alert-info text-center">
                        Không có báo cáo nào
                    </div>
                ) : (
                    <div className="card">
                        <div className="table-responsive">
                            <table className="table table-hover mb-0">
                                <thead className="table-light">
                                    <tr>
                                        <th>Thời gian</th>
                                        <th>Người gửi</th>
                                        <th>Loại vấn đề</th>
                                        <th>Mô tả</th>
                                        <th>Trạng thái</th>
                                        <th>Thao tác</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {reports.map((report) => (
                                        <tr key={report.id}>
                                            <td>
                                                <small>{formatDate(report.createdAt)}</small>
                                            </td>
                                            <td>
                                                <strong>{report.name}</strong>
                                                <br />
                                                <small className="text-muted">{report.email}</small>
                                            </td>
                                            <td>
                                                <span className="badge bg-secondary">
                                                    {issueTypeLabels[report.issueType] || report.issueType}
                                                </span>
                                            </td>
                                            <td>
                                                <div style={{ maxWidth: '300px' }} className="text-truncate">
                                                    {report.description}
                                                </div>
                                            </td>
                                            <td>
                                                <span className={`badge ${statusLabels[report.status]?.class || 'bg-secondary'}`}>
                                                    {statusLabels[report.status]?.label || report.status}
                                                </span>
                                            </td>
                                            <td>
                                                <div className="btn-group btn-group-sm">
                                                    <button
                                                        className="btn btn-outline-primary"
                                                        onClick={() => {
                                                            setSelectedReport(report);
                                                            setAdminNotes(report.adminNotes || '');
                                                        }}
                                                        title="Xem chi tiết"
                                                    >
                                                        👁️
                                                    </button>
                                                    <button
                                                        className="btn btn-outline-danger"
                                                        onClick={() => handleDeleteReport(report.id)}
                                                        title="Xóa"
                                                    >
                                                        🗑️
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                )}

                {/* Detail Modal */}
                {selectedReport && (
                    <>
                        <div className="modal-backdrop fade show" style={{ zIndex: 1050 }} onClick={() => setSelectedReport(null)} />
                        <div className="modal fade show d-block" style={{ zIndex: 1055 }}>
                            <div className="modal-dialog modal-lg modal-dialog-centered">
                                <div className="modal-content">
                                    <div className="modal-header bg-primary text-white">
                                        <h5 className="modal-title">
                                            Chi tiết báo cáo
                                        </h5>
                                        <button
                                            type="button"
                                            className="btn-close btn-close-white"
                                            onClick={() => setSelectedReport(null)}
                                        />
                                    </div>
                                    <div className="modal-body">
                                        <div className="row mb-3">
                                            <div className="col-md-6">
                                                <strong>Người gửi:</strong>
                                                <p className="mb-0">{selectedReport.name}</p>
                                            </div>
                                            <div className="col-md-6">
                                                <strong>Email:</strong>
                                                <p className="mb-0">
                                                    <a href={`mailto:${selectedReport.email}`}>
                                                        {selectedReport.email}
                                                    </a>
                                                </p>
                                            </div>
                                        </div>
                                        <div className="row mb-3">
                                            <div className="col-md-6">
                                                <strong>Loại vấn đề:</strong>
                                                <p className="mb-0">
                                                    <span className="badge bg-secondary">
                                                        {issueTypeLabels[selectedReport.issueType]}
                                                    </span>
                                                </p>
                                            </div>
                                            <div className="col-md-6">
                                                <strong>Thời gian gửi:</strong>
                                                <p className="mb-0">{formatDate(selectedReport.createdAt)}</p>
                                            </div>
                                        </div>
                                        <div className="mb-3">
                                            <strong>Mô tả chi tiết:</strong>
                                            <div className="p-3 bg-light rounded mt-1">
                                                {selectedReport.description}
                                            </div>
                                        </div>
                                        <div className="mb-3">
                                            <strong>Trạng thái hiện tại:</strong>
                                            <span className={`badge ms-2 ${statusLabels[selectedReport.status]?.class}`}>
                                                {statusLabels[selectedReport.status]?.label}
                                            </span>
                                        </div>
                                        <div className="mb-3">
                                            <label className="form-label fw-bold">Ghi chú của Admin:</label>
                                            <textarea
                                                className="form-control"
                                                rows={3}
                                                value={adminNotes}
                                                onChange={(e) => setAdminNotes(e.target.value)}
                                                placeholder="Nhập ghi chú xử lý..."
                                            />
                                        </div>
                                    </div>
                                    <div className="modal-footer">
                                        <button
                                            className="btn btn-secondary"
                                            onClick={() => setSelectedReport(null)}
                                        >
                                            Đóng
                                        </button>
                                        {selectedReport.status !== 'in-progress' && (
                                            <button
                                                className="btn btn-primary"
                                                onClick={() => handleUpdateStatus(selectedReport.id, 'in-progress')}
                                                disabled={updating}
                                            >
                                                {updating ? (
                                                    <span className="spinner-border spinner-border-sm me-1" />
                                                ) : null}
                                                Đang xử lý
                                            </button>
                                        )}
                                        {selectedReport.status !== 'resolved' && (
                                            <button
                                                className="btn btn-success"
                                                onClick={() => handleUpdateStatus(selectedReport.id, 'resolved')}
                                                disabled={updating}
                                            >
                                                {updating ? (
                                                    <span className="spinner-border spinner-border-sm me-1" />
                                                ) : null}
                                                Đã giải quyết
                                            </button>
                                        )}
                                    </div>
                                </div>
                            </div>
                        </div>
                    </>
                )}
            </div>
        </AdminRoute>
    );
}
