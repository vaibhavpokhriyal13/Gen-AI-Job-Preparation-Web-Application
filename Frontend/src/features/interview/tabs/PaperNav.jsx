import { NavLink } from "react-router"

const PaperNav = ({ id }) => (
    <nav className="toggle" aria-label="Documents">
        <NavLink to={`/interview/${id}/resume`}>Resume</NavLink>
        <NavLink to={`/interview/${id}/cover-letter`}>Cover letter</NavLink>
    </nav>
)

export default PaperNav
