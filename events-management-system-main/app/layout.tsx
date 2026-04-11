// app/layout.tsx
import './globals.css';
import { AuthProvider } from '@/components/lib/auth/AuthContext';
import Navigation from '@/components/Navigation';
import ReportIssue from '@/components/ReportIssue';
import Script from 'next/script';

export const metadata = {
    title: 'Event Management System',
    description: 'Manage and discover amazing events',
};

export default function RootLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    return (
        <html lang="vi">
        <body>
        <AuthProvider>
            <div className="d-flex flex-column min-vh-100">
                <Navigation />
                <main className="flex-grow-1">
                    {children}
                </main>
            </div>
            <ReportIssue />
        </AuthProvider>
        <Script 
            src="https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/js/bootstrap.bundle.min.js" 
            strategy="afterInteractive"
        />
        </body>
        </html>
    );
}