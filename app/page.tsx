
'use client'
import React, { useEffect, useState } from 'react'




type User = {
    email: string
    password: string 
    name?: string
}

type Session = {
    email: string
    token: string
    name?: string
}

const USERS_KEY = 'demo_app_users_v1'
const SESSION_KEY = 'demo_app_session_v1'


const loadUsers = (): User[] => {
    try {
        return JSON.parse(localStorage.getItem(USERS_KEY) || '[]')
    } catch {
        return []
    }
}

const saveUsers = (users: User[]) => {
    localStorage.setItem(USERS_KEY, JSON.stringify(users))
}

const saveSession = (session: Session) => {
    localStorage.setItem(SESSION_KEY, JSON.stringify(session))
}

const loadSession = (): Session | null => {
    try {
        return JSON.parse(localStorage.getItem(SESSION_KEY) || 'null')
    } catch {
        return null
    }
}

const clearSession = () => {
    localStorage.removeItem(SESSION_KEY)
}

const generateToken = () => {
    return Math.random().toString(36).slice(2) + Date.now().toString(36)
}

// Simple styles
const containerStyle: React.CSSProperties = {
    fontFamily: 'Inter, Roboto, sans-serif',
    minHeight: '100vh',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    background: '#f5f7fb',
    padding: 20,
}

const cardStyle: React.CSSProperties = {
    width: 420,
    maxWidth: '100%',
    background: 'white',
    borderRadius: 10,
    boxShadow: '0 6px 18px rgba(20,20,50,0.08)',
    padding: 24,
}

const inputStyle: React.CSSProperties = {
    width: '100%',
    padding: '10px 12px',
    marginBottom: 12,
    borderRadius: 6,
    border: '1px solid #e2e8f0',
    fontSize: 14,
}

const buttonStyle: React.CSSProperties = {
    width: '100%',
    padding: '10px 12px',
    borderRadius: 6,
    border: 'none',
    background: '#2563eb',
    color: 'white',
    cursor: 'pointer',
    fontSize: 15,
}


export default function Page() {
    const [mode, setMode] = useState<'login' | 'register'>('login')
    const [users, setUsers] = useState<User[]>([])
    const [session, setSession] = useState<Session | null>(null)

    // form state
    const [name, setName] = useState('')
    const [email, setEmail] = useState('')
    const [password, setPassword] = useState('')
    const [confirmPassword, setConfirmPassword] = useState('')
    const [error, setError] = useState<string | null>(null)
    const [loading, setLoading] = useState(false)

    useEffect(() => {
        setUsers(loadUsers())
        setSession(loadSession())
    }, [])

    useEffect(() => {
        // clear messages when switching mode
        setError(null)
        setName('')
        setEmail('')
        setPassword('')
        setConfirmPassword('')
    }, [mode])

    const handleRegister = async (e?: React.FormEvent) => {
        e?.preventDefault()
        setError(null)

        if (!email || !password || !name) {
            setError('Please fill all required fields.')
            return
        }

        if (password.length < 6) {
            setError('Password needs to be at least 6 characters.')
            return
        }

        if (password !== confirmPassword) {
            setError('Passwords do not match.')
            return
        }

        setLoading(true)
        try {
            const existing = users.find((u) => u.email.toLowerCase() === email.toLowerCase())
            if (existing) {
                setError('A user with that email already exists.')
                return
            }

            const newUser: User = { email: email.toLowerCase(), password, name }
            const next = [...users, newUser]
            setUsers(next)
            saveUsers(next)

            // auto-login after register
            const s: Session = { email: newUser.email, token: generateToken(), name }
            saveSession(s)
            setSession(s)
        } finally {
            setLoading(false)
        }
    }

    const handleLogin = async (e?: React.FormEvent) => {
        e?.preventDefault()
        setError(null)

        if (!email || !password) {
            setError('Please enter email and password.')
            return
        }

        setLoading(true)
        try {
            const found = users.find(
                (u) => u.email.toLowerCase() === email.toLowerCase() && u.password === password
            )
            if (!found) {
                setError('Invalid email or password.')
                return
            }

            const s: Session = { email: found.email, token: generateToken(), name: found.name }
            saveSession(s)
            setSession(s)
        } finally {
            setLoading(false)
        }
    }

    const handleLogout = () => {
        clearSession()
        setSession(null)
        setMode('login')
    }

    useEffect(() => {
        const btn = document.createElement('button')
        btn.textContent = 'To-Do'
        Object.assign(btn.style, {
            position: 'fixed',
            right: '20px',
            bottom: '20px',
            padding: '10px 14px',
            borderRadius: '8px',
            background: '#10b981',
            color: 'white',
            border: 'none',
            cursor: 'pointer',
            zIndex: '9999',
            boxShadow: '0 6px 18px rgba(0,0,0,0.12)',
            fontWeight: '600',
        })
        const onClick = () => {
           
            window.location.pathname = '/toDo'
        }
        btn.addEventListener('click', onClick)
        document.body.appendChild(btn)

        return () => {
            btn.removeEventListener('click', onClick)
            btn.remove()
        }
    }, [])

    if (session) {
        return (
            <div style={containerStyle}>
                <div style={cardStyle}>
                    <h2 style={{ marginTop: 0 }}>Welcome back{session.name ? `, ${session.name}` : ''}!</h2>
                    <p style={{ color: '#475569' }}>You are signed in as <strong>{session.email}</strong>.</p>

                    <div style={{ marginTop: 16 }}>
                        <button style={{ ...buttonStyle, background: '#ef4444' }} onClick={handleLogout}>
                            Sign out
                        </button>
                    </div>

                    <div style={{ marginTop: 18, color: '#64748b', fontSize: 13 }}>
                        This demo uses browser localStorage for users and session. Do not use this approach in
                        production. Replace with secure server-side authentication (e.g., NextAuth, JWT, or your
                        own backend).
                    </div>
                </div>
            </div>
        )
    }

    return (
        <div style={containerStyle}>
            <div style={cardStyle}>
                <div style={{ display: 'flex', gap: 8, marginBottom: 18 }}>
                    <button
                        onClick={() => setMode('login')}
                        style={{
                            flex: 1,
                            padding: '8px 10px',
                            borderRadius: 8,
                            border: mode === 'login' ? '2px solid #2563eb' : '1px solid #e6eefc',
                            background: mode === 'login' ? '#eef4ff' : 'transparent',
                            cursor: 'pointer',
                            fontWeight: 600,
                        }}
                    >
                        Login
                    </button>
                    <button
                        onClick={() => setMode('register')}
                        style={{
                            flex: 1,
                            padding: '8px 10px',
                            borderRadius: 8,
                            border: mode === 'register' ? '2px solid #2563eb' : '1px solid #e6eefc',
                            background: mode === 'register' ? '#eef4ff' : 'transparent',
                            cursor: 'pointer',
                            fontWeight: 600,
                        }}
                    >
                        Register
                    </button>
                </div>

                <h2 style={{ marginTop: 0, marginBottom: 8 }}>
                    {mode === 'login' ? 'Sign in to your account' : 'Create a new account'}
                </h2>

                <form
                    onSubmit={mode === 'login' ? handleLogin : handleRegister}
                    aria-label={mode === 'login' ? 'Login form' : 'Register form'}
                >
                    {mode === 'register' && (
                        <input
                            style={inputStyle}
                            placeholder="Full name"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            required
                        />
                    )}

                    <input
                        style={inputStyle}
                        placeholder="Email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        type="email"
                        required
                    />

                    <input
                        style={inputStyle}
                        placeholder="Password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        type="password"
                        required
                    />

                    {mode === 'register' && (
                        <input
                            style={inputStyle}
                            placeholder="Confirm password"
                            value={confirmPassword}
                            onChange={(e) => setConfirmPassword(e.target.value)}
                            type="password"
                            required
                        />
                    )}

                    {error && (
                        <div style={{ color: '#b91c1c', marginBottom: 12, fontSize: 13 }}>{error}</div>
                    )}

                    <button type="submit" style={buttonStyle} disabled={loading}>
                        {loading ? 'Please wait...' : mode === 'login' ? 'Sign in' : 'Create account'}
                    </button>
                </form>

                <div style={{ marginTop: 12, color: '#475569', fontSize: 13 }}>
                    This is a client-only demo. For production use a secure backend (NextAuth.js, OAuth,
                    session cookies, or JWTs).
                </div>
            </div>
        </div>
    )
}
