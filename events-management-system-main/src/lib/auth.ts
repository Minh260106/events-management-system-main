import jwt from 'jsonwebtoken'
import bcrypt from 'bcryptjs'
import { NextRequest, NextResponse } from 'next/server'

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key'

export interface JWTPayload {
    userId: string
    email: string
    name: string
    role: string
}

export function generateToken(payload: JWTPayload): string {
    return jwt.sign(payload, JWT_SECRET, { expiresIn: '7d' })
}

export function verifyToken(token: string): JWTPayload {
    return jwt.verify(token, JWT_SECRET) as JWTPayload
}

export async function hashPassword(password: string): Promise<string> {
    return bcrypt.hash(password, 12)
}

export async function verifyPassword(password: string, hashedPassword: string): Promise<boolean> {
    return bcrypt.compare(password, hashedPassword)
}

// API Authorization Helper
export function getAuthFromRequest(request: NextRequest): JWTPayload | null {
    try {
        const authHeader = request.headers.get('authorization')
        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            return null
        }
        const token = authHeader.split(' ')[1]
        return verifyToken(token)
    } catch {
        return null
    }
}

export function requireAuth(request: NextRequest): { user: JWTPayload } | { error: NextResponse } {
    const user = getAuthFromRequest(request)
    if (!user) {
        return {
            error: NextResponse.json(
                { success: false, error: 'Unauthorized - Please login' },
                { status: 401 }
            )
        }
    }
    return { user }
}

export function requireAdmin(request: NextRequest): { user: JWTPayload } | { error: NextResponse } {
    const user = getAuthFromRequest(request)
    if (!user) {
        return {
            error: NextResponse.json(
                { success: false, error: 'Unauthorized - Please login' },
                { status: 401 }
            )
        }
    }
    if (user.role !== 'admin') {
        return {
            error: NextResponse.json(
                { success: false, error: 'Forbidden - Admin access required' },
                { status: 403 }
            )
        }
    }
    return { user }
}