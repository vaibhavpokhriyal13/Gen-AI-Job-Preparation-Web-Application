import { Navigate, Outlet } from "react-router"
import { useAuth } from "../hooks/useAuth"
import Waking from "../../../ui/Waking"

const Protected = () => {
    const { loading, user } = useAuth()
    if (loading) return <main className="center"><Waking /></main>
    return user ? <Outlet /> : <Navigate to="/login" replace />
}

export default Protected
