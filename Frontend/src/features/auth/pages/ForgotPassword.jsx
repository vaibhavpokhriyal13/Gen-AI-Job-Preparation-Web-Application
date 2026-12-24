import { useState } from "react"
import { Link } from "react-router"
import { forgotPassword } from "../services/auth.api"
import { Door } from "../../../ui/art"
import { errorText } from "../../../ui/text"

const ForgotPassword = () => {
    const [email, setEmail] = useState("")
    const [busy, setBusy] = useState(false)
    const [error, setError] = useState("")
    const [sent, setSent] = useState(false)

    const submit = async (e) => {
        e.preventDefault()
        if (busy) return
        if (!/^\S+@\S+\.\S+$/.test(email.trim())) return setError("Enter your email, like name@company.com.")
        setBusy(true)
        try {
            await forgotPassword(email.trim())
            setSent(true)
        } catch (err) {
            setError(errorText(err, "We couldn’t send the email. Please try again."))
        } finally {
            setBusy(false)
        }
    }

    return (
        <main className="door">
            <section className="words">
                <div>
                    <Link className="brand" to="/login" style={{ font: "400 24px var(--serif)", textDecoration: "none" }}>PrepAi</Link>
                    <h1 className="title title--big" style={{ marginTop: "clamp(20px, 4vw, 52px)" }}>Lost your key?</h1>
                    <p className="lead">We’ll email you a link to choose a new password.</p>
                </div>
                <Door open={sent} plate="Green room" />
            </section>
            <section className="sheet" aria-label="Reset your password">
                {sent
                    ? <div role="status"><h2 className="head">Check your email</h2><p style={{ marginTop: 8 }}>If {email.trim()} has an account, a link is on its way. It works once, for 30 minutes. Look in your spam folder too.</p></div>
                    : <form onSubmit={submit} noValidate style={{ marginTop: 0 }}>
                        <label className="field">Email<input className="input" type="email" name="email" autoComplete="email" placeholder="name@company.com" value={email} onChange={(e) => { setEmail(e.target.value); setError("") }} /></label>
                        <p className="error" role="alert" hidden={!error}>{error}</p>
                        <button className="btn btn--dark btn--big" aria-busy={busy}>{busy ? "Sending…" : "Email me a link"}</button>
                    </form>}
                <Link className="link" to="/login" style={{ display: "inline-flex", alignItems: "center", marginTop: 16 }}>Back to sign in</Link>
            </section>
        </main>
    )
}

export default ForgotPassword
