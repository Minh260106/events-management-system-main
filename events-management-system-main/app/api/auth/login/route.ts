import { NextResponse } from 'next/server'
import { verifyPassword, generateToken } from '@/lib/auth'
import { getDBConnection } from '@/lib/dbConnection'

export const runtime = 'nodejs';

export async function POST(request: Request) {
    try {
        const { email, password } = await request.json()

        // Validate input
        if (!email || !password) {
            return NextResponse.json(
                { success: false, error: 'Email and password are required' },
                { status: 400 }
            )
        }

        const pool = await getDBConnection()

        // Find user by email in SQL Server
        const result = await pool.request()
            .input('email', email)
            .query(`SELECT CustomerID, FullName, Email, PasswordHash FROM Customer WHERE Email = @email`)

        if (result.recordset.length === 0) {
            return NextResponse.json(
                { success: false, error: 'Invalid email or password' },
                { status: 401 }
            )
        }

        const user = result.recordset[0]

        // Verify password
        const isValidPassword = await verifyPassword(password, user.PasswordHash || '')
        if (!isValidPassword) {
            return NextResponse.json(
                { success: false, error: 'Invalid email or password' },
                { status: 401 }
            )
        }

        // Determine role (admin if email matches admin email)
        const role = email === 'chuducngocminh2606@gmail.com' ? 'admin' : 'user'

        // Generate JWT token
        const token = generateToken({
            userId: user.CustomerID.toString(),
            email: user.Email,
            name: user.FullName,
            role: role
        })

        // Return user data with JWT token
        return NextResponse.json({
            success: true,
            data: {
                id: user.CustomerID.toString(),
                email: user.Email,
                name: user.FullName,
                role: role
            },
            token
        })

    } catch (error) {
        console.error('Login error:', error)
        return NextResponse.json(
            { success: false, error: 'Login failed' },
            { status: 500 }
        )
    }
}

