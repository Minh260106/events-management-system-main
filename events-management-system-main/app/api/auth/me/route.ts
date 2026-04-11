import { NextRequest, NextResponse } from 'next/server';
import { verifyToken } from '@/lib/auth';
import { getDBConnection } from '@/lib/dbConnection';

export const runtime = 'nodejs';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
    try {
        const authHeader = request.headers.get('authorization');
        const token = authHeader?.replace('Bearer ', '');

        if (!token) {
            return NextResponse.json(
                { success: false, error: 'Missing token' },
                { status: 401 }
            );
        }

        const decoded = verifyToken(token);
        
        const pool = await getDBConnection();
        const result = await pool.request()
            .input('email', decoded.email)
            .query('SELECT CustomerID as id, Email as email, FullName as name FROM Customer WHERE Email = @email');
        
        const user = result.recordset[0];

        if (!user) {
            return NextResponse.json(
                { success: false, error: 'User not found' },
                { status: 404 }
            );
        }

        // Determine role based on email
        const role = decoded.email === 'chuducngocminh2606@gmail.com' ? 'admin' : 'user';

        return NextResponse.json({
            success: true,
            data: {
                id: user.id,
                email: user.email,
                name: user.name,
                role: role,
            }
        });
    } catch (error) {
        console.error('Auth me error:', error);
        return NextResponse.json(
            { success: false, error: 'Token is invalid or expired' },
            { status: 401 }
        );
    }
}

