import { useState } from "react"
import { Link } from "react-router"
import { resetPassword } from "../services/auth.api"
import { Door } from "../../../ui/art"
import { errorText } from "../../../ui/text"

const ResetPassword = () => {
    // The token sits after "#", so it never reaches server logs or other sites
    const [token] = useState(() => window.location.hash.slice(1))
    const [password, setPassword] = useState("")
    const [show, setShow] = useState(false)
    const [busy, setBusy] = useState(false)
    const [error, setError] = useState(token ? "" : "This link is incomplete. Open the newest email again, or ask for a new link.")
    const [done, setDone] = useState(false)

    const submit = async (e) => {
        e.preventDefault()
        if (busy) return
        if (password.length < 6) return setError("Use at least 6 characters for your password.")
        setBusy(true)
        try {
            await resetPassword(token, password)
            localStorage.removeItem("auth_token")
            window.history.replaceState(null, "", window.location.pathname)
            setDone(true)
        } catch (err) {
            setError(errorText(err, "We couldn’t change your password. Please try again."))
        } finally {
            setBusy(false)
        }
    }

    return (
        <main className="door">
            <section className="words">
                <div>
                    <p style={{ font: "400 24px var(--serif)" }}>PrepAi</p>
                    <h1 className="title title--big" style={{ marginTop: "clamp(20px, 4vw, 52px)" }}>{done ? "The door is open" : "Choose a new password"}</h1>
                    <p className="lead">{done ? "Your password is changed. Every other device has been signed out." : "You’ll use it the next time you sign in."}</p>
                </div>
                <Door open={done || password.length >= 6} plate="Green room" />
            </section>
            <section className="sheet" aria-label="New password">
                {done
                    ? <Link className="btn btn--dark btn--big" to="/login" style={{ width: "100%" }}>Sign in</Link>
                    : <form onSubmit={submit} noValidate style={{ marginTop: 0 }}>
                        <div>
                            <div className="row" style={{ justifyContent: "space-between" }}>
                                <label className="strong" htmlFor="password">New password</label>
                                <button type="button" className="link" aria-pressed={show} onClick={() => setShow(!show)} style={{ minHeight: 28 }}>{show ? "Hide" : "Show"}</button>
                            </div>
                            <input className="input" id="password" type={show ? "text" : "password"} autoComplete="new-password" value={password} onChange={(e) => { setPassword(e.target.value); if (token) setError("") }} />
                        </div>
                        <p className="error" role="alert" hidden={!error}>{error}</p>
                        <button className="btn btn--dark btn--big" aria-busy={busy} disabled={!token}>{busy ? "Saving…" : "Save new password"}</button>
                        <Link className="link" to="/forgot-password" style={{ display: "inline-flex", alignItems: "center" }}>Ask for a new link</Link>
                    </form>}
            </section>
        </main>
    )
}

export default ResetPassword
