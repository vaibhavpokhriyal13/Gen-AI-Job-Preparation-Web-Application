import { useState } from "react"
import { Link, Navigate } from "react-router"
import { useAuth } from "../hooks/useAuth"
import { Door } from "../../../ui/art"
import Waking from "../../../ui/Waking"

const strengthOf = (pw) => (pw.length >= 8) + (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) + /[0-9]/.test(pw) + /[^A-Za-z0-9]/.test(pw)

const SignIn = ({ creating = false }) => {
    const { user, loading, handleLogin, handleRegister } = useAuth()
    const [form, setForm] = useState({ username: "", email: "", password: "", confirm: "" })
    const [show, setShow] = useState(false)
    const [busy, setBusy] = useState(false)
    const [error, setError] = useState("")

    if (user) return <Navigate to="/" replace />

    const { username, email, password, confirm } = form
    const problem = creating && !username.trim() ? "Choose a username."
        : !/^\S+@\S+\.\S+$/.test(email.trim()) ? "Enter your email, like name@company.com."
            : !password ? "Enter your password."
                : creating && password.length < 6 ? "Use at least 6 characters for your password."
                    : creating && password !== confirm ? "The two passwords do not match." : ""
    const strength = strengthOf(password)
    const field = (name) => ({ id: name, name, value: form[name], onChange: (e) => { setForm({ ...form, [name]: e.target.value }); setError("") } })

    const submit = async (e) => {
        e.preventDefault()
        if (busy) return
        if (problem) return setError(problem)
        setBusy(true)
        const result = await (creating ? handleRegister(form) : handleLogin(form))
        if (!result.success) {
            setError(result.error)
            setBusy(false)
        }
    }

    return (
        <main className="door">
            <section className="words">
                <div>
                    <p className="brand" style={{ font: "400 24px var(--serif)" }}>PrepAi</p>
                    <h1 className="title title--big" style={{ marginTop: "clamp(20px, 4vw, 52px)" }}>{creating ? "Your name goes on the door" : "Your seat is waiting"}</h1>
                    <p className="lead">{creating ? "Make an account to keep your plans, answers and feedback in one place." : "Sign in to pick up your interview practice."}</p>
                </div>
                <Door open={!problem} plate={(creating && username.trim()) || "Green room"} />
            </section>
            <section className="sheet" aria-label={creating ? "Create account" : "Sign in"}>
                <div className="toggle">
                    <Link to="/login" replace aria-current={creating ? undefined : "page"}>Sign in</Link>
                    <Link to="/register" replace aria-current={creating ? "page" : undefined}>Create account</Link>
                </div>
                <form onSubmit={submit} noValidate>
                    {creating && <label className="field">Username<input className="input" autoComplete="username" {...field("username")} /></label>}
                    <label className="field">Email<input className="input" type="email" autoComplete="email" placeholder="name@company.com" {...field("email")} /></label>
                    <div>
                        <div className="row" style={{ justifyContent: "space-between" }}>
                            <label className="strong" htmlFor="password">Password</label>
                            <button type="button" className="link" aria-pressed={show} onClick={() => setShow(!show)} style={{ minHeight: 28 }}>{show ? "Hide" : "Show"}</button>
                        </div>
                        <input className="input" type={show ? "text" : "password"} autoComplete={creating ? "new-password" : "current-password"} {...field("password")} />
                        {creating
                            ? <div className="row" style={{ marginTop: 10, flexWrap: "nowrap" }}>
                                <div className="bars" aria-hidden="true" style={{ flex: 1 }}>{[1, 2, 3, 4].map((k) => <span key={k} className={k <= strength ? "on" : ""} />)}</div>
                                <span className="small soft" role="status">{!password ? "8 or more characters is best" : strength < 2 ? "Weak" : strength < 4 ? "Good" : "Strong"}</span>
                            </div>
                            : <Link className="link small" to="/forgot-password" style={{ display: "inline-flex", alignItems: "center" }}>Forgot your password?</Link>}
                    </div>
                    {creating && <label className="field">Confirm password<input className="input" type={show ? "text" : "password"} autoComplete="new-password" {...field("confirm")} /></label>}
                    <p className="error" role="alert" hidden={!error}>{error}</p>
                    <button className="btn btn--dark btn--big" aria-busy={busy}>{busy ? (creating ? "Creating your account…" : "Signing you in…") : creating ? "Create account" : "Sign in"}</button>
                    {(loading || busy) && <div className="soft"><Waking>One moment…</Waking></div>}
                </form>
            </section>
        </main>
    )
}

export default SignIn
