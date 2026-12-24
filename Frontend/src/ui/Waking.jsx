import { useEffect, useState } from "react"

/** The free server sleeps when nobody uses it, so say so if the first answer is slow. */
const Waking = ({ children = "Loading…" }) => {
    const [slow, setSlow] = useState(false)
    useEffect(() => {
        const timer = setTimeout(() => setSlow(true), 5000)
        return () => clearTimeout(timer)
    }, [])
    return <p role="status">{slow ? "The server was asleep and is waking up. This can take up to a minute." : children}</p>
}

export default Waking
