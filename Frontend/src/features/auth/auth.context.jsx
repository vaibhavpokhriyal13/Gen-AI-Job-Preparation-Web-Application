import { useState, useEffect } from "react";
import { AuthContext } from "./AuthContext.js"
import { getMe } from "./services/auth.api.js"

export const AuthProvider = ({ children }) => {

    // Hydrate from localStorage immediately so Protected doesn't redirect on refresh
    const [user, setUser] = useState(() => {
        try {
            const cached = localStorage.getItem("auth_user")
            return cached ? JSON.parse(cached) : null
        } catch {
            return null
        }
    })

    // loading=false when we already have a cached user, so Protected doesn't flash
    const [loading, setLoading] = useState(() => {
        return !localStorage.getItem("auth_user")
    })

    // Keep localStorage in sync whenever user changes
    useEffect(() => {
        if (user) {
            localStorage.setItem("auth_user", JSON.stringify(user))
        } else {
            localStorage.removeItem("auth_user")
        }
    }, [user])

    // Verify the session once for the whole app (previously every useAuth() call re-ran this).
    // A 401 means the cached user is stale: clear it so Protected sends them to /login.
    useEffect(() => {
        let cancelled = false
        const verifySession = async () => {
            try {
                const data = await getMe()
                if (!cancelled && data?.user) setUser(data.user)
            } catch (err) {
                if (!cancelled && err.response?.status === 401) {
                    setUser(null)
                    localStorage.removeItem("auth_token")
                }
            } finally {
                if (!cancelled) setLoading(false)
            }
        }
        verifySession()
        return () => { cancelled = true }
    }, [])

    // A session can also end while the app is open
    useEffect(() => {
        const signOut = () => {
            setUser(null)
            localStorage.removeItem("auth_token")
        }
        window.addEventListener("signed-out", signOut)
        return () => window.removeEventListener("signed-out", signOut)
    }, [])

    return (
        <AuthContext.Provider value={{ user, setUser, loading, setLoading }}>
            {children}
        </AuthContext.Provider>
    )
}
