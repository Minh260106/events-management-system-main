'use client';

import { useState, useEffect } from 'react';
import { getEventImageUrl } from '@/lib/imageUtils';

interface Event {
    eventId: string;
    eventName: string;
    location: string;
    startDate: string;
    endDate: string;
    category: string;
    status: string;
}

interface CategoryStat {
    category: string;
    eventCount: number;
}

interface RevenueStat {
    eventId: string;
    eventName: string;
    totalRegistrations: number;
    totalRevenue: number;
    averageTicketValue: number;
}

export default function Dashboard() {
    const [upcomingEvents, setUpcomingEvents] = useState<Event[]>([]);
    const [categoryStats, setCategoryStats] = useState<CategoryStat[]>([]);
    const [revenueStats, setRevenueStats] = useState<RevenueStat[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchDashboardData();
    }, []);

    const fetchDashboardData = async () => {
        try {
            setLoading(true);

            // Fetch all data in parallel
            const [eventsRes, categoriesRes, revenueRes] = await Promise.all([
                fetch('/api/events/upcoming'),
                fetch('/api/events/category-stats'),
                fetch('/api/analytics/revenue')
            ]);

            const eventsData = await eventsRes.json();
            const categoriesData = await categoriesRes.json();
            const revenueData = await revenueRes.json();

            if (eventsData.success) setUpcomingEvents(eventsData.data);
            if (categoriesData.success) setCategoryStats(categoriesData.data);
            if (revenueData.success) setRevenueStats(revenueData.data);

        } catch (error) {
            console.error('Error fetching dashboard data:', error);
        } finally {
            setLoading(false);
        }
    };

    if (loading) {
        return (
            <div className="min-vh-100 d-flex align-items-center justify-content-center" style={{ background: 'linear-gradient(135deg, #f8fafc 0%, #e0e7ef 100%)' }}>
                <div className="text-center">
                    <div className="spinner-border text-primary mb-3" style={{ width: '3rem', height: '3rem' }} role="status"></div>
                    <p className="mt-4 text-secondary">Loading dashboard...</p>
                </div>
            </div>
        );
    }

    return (
        <div className="p-4">
            {/* Category Statistics */}
            <div className="card mb-4 p-4">
                <h2 className="h4 fw-bold mb-4 text-dark">Events by Category</h2>
                <div className="row row-cols-2 row-cols-md-4 g-3">
                    {categoryStats.map(stat => (
                        <div key={stat.category} className="col text-center p-3 bg-light rounded border border-primary-subtle">
                            <div className="h5 fw-bold text-primary">{stat.eventCount}</div>
                            <div className="small text-secondary fw-medium">{stat.category}</div>
                        </div>
                    ))}
                </div>
            </div>

            {/* Upcoming Events */}
            <div className="card mb-4 p-4">
                <h2 className="h4 fw-bold mb-4 text-dark">🎉 Sự Kiện Sắp Diễn Ra</h2>
                <div className="row g-4">
                    {upcomingEvents.map(event => (
                        <div key={event.eventId} className="col-md-6 col-lg-4">
                            <div className="card h-100 shadow-sm border-0 overflow-hidden" style={{ transition: 'transform 0.3s ease' }} onMouseEnter={(e) => {
                                (e.currentTarget as HTMLElement).style.transform = 'translateY(-8px)';
                                (e.currentTarget as HTMLElement).style.boxShadow = '0 10px 25px rgba(0,0,0,0.2)';
                            }} onMouseLeave={(e) => {
                                (e.currentTarget as HTMLElement).style.transform = 'translateY(0)';
                                (e.currentTarget as HTMLElement).style.boxShadow = '0 0.125rem 0.25rem rgba(0,0,0,0.075)';
                            }}>
                                {/* Event Image */}
                                <div style={{ height: '200px', overflow: 'hidden', backgroundColor: '#f0f0f0' }}>
                                    <img
                                        src={getEventImageUrl(event.category, event.eventName)}
                                        alt={event.eventName}
                                        style={{
                                            width: '100%',
                                            height: '100%',
                                            objectFit: 'cover',
                                            transition: 'transform 0.3s ease'
                                        }}
                                        onMouseEnter={(e) => {
                                            (e.target as HTMLImageElement).style.transform = 'scale(1.1)';
                                        }}
                                        onMouseLeave={(e) => {
                                            (e.target as HTMLImageElement).style.transform = 'scale(1)';
                                        }}
                                        onError={(e) => {
                                            (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1492684223066-81342ee5ff30?w=500&h=300&fit=crop';
                                        }}
                                    />
                                </div>
                                
                                {/* Card Content */}
                                <div className="card-body">
                                    <h5 className="card-title fw-bold text-dark mb-2" style={{ fontSize: '1.1rem', minHeight: '2.5rem' }}>
                                        {event.eventName}
                                    </h5>
                                    <p className="card-text text-secondary mb-2" style={{ fontSize: '0.9rem' }}>
                                        📍 {event.location}
                                    </p>
                                    <p className="card-text text-secondary mb-3" style={{ fontSize: '0.9rem' }}>
                                        📅 {new Date(event.startDate).toLocaleDateString('vi-VN')}
                                    </p>
                                    <div className="d-flex gap-2">
                                        <span className="badge bg-info text-dark fw-semibold" style={{ fontSize: '0.85rem' }}>
                                            {event.category}
                                        </span>
                                        <span className="badge bg-success text-white fw-semibold" style={{ fontSize: '0.85rem' }}>
                                            {event.status}
                                        </span>
                                    </div>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>

                {upcomingEvents.length === 0 && (
                    <div className="text-center py-5">
                        <p className="text-muted">Không có sự kiện sắp diễn ra</p>
                    </div>
                )}
            </div>

            {/* Revenue Statistics */}
            <div className="card mb-4 p-4">
                <h2 className="h4 fw-bold mb-4 text-dark">Revenue Overview</h2>
                <div className="d-flex flex-column gap-3">
                    {revenueStats.map(stat => (
                        <div key={stat.eventId} className="d-flex justify-content-between align-items-center border-bottom pb-3">
                            <div>
                                <div className="fw-semibold text-dark">{stat.eventName}</div>
                                <div className="small text-secondary">{stat.totalRegistrations} registrations</div>
                            </div>
                            <div className="text-end">
                                <div className="fw-bold text-success h6 mb-0">${stat.totalRevenue.toLocaleString()}</div>
                                <div className="small text-secondary">Avg: ${stat.averageTicketValue}</div>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
}