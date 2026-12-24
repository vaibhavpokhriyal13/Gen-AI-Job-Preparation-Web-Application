import { useEffect, useRef } from "react"
import { Link, NavLink, useLocation, useNavigate } from "react-router"
import { useAuth } from "../features/auth/hooks/useAuth"

const MAIN_LINKS = [["/", "New plan"], ["/applications", "Applications"], ["/progress", "Progress"]]

const Header = ({ links = MAIN_LINKS, label = "Main", children }) => {
    const { handleLogout } = useAuth()
    const navigate = useNavigate()
    const { pathname } = useLocation()
    const nav = useRef(null)

    // On phones the row scrolls sideways, so bring the current tab into view
    useEffect(() => {
        const show = () => {
            const current = nav.current?.querySelector("[aria-current]")
            if (current) nav.current.scrollLeft = current.offsetLeft - nav.current.offsetLeft - 60
        }
        // Runs now, and again when the font arrives and the tabs change width
        const observer = new ResizeObserver(show)
        for (const link of nav.current.children) observer.observe(link)
        return () => observer.disconnect()
    }, [pathname])

    const logOut = async () => {
        await handleLogout()
        navigate("/login")
    }

    return (
        <header className="top">
            <Link className="brand" to="/">PrepAi</Link>
            <nav className="nav" ref={nav} aria-label={label}>
                {links.map(([to, name]) => <NavLink key={to} to={to} end>{name}</NavLink>)}
            </nav>
            {children}
            <button type="button" className="quiet" onClick={logOut}>Log out</button>
        </header>
    )
}

export default Header
