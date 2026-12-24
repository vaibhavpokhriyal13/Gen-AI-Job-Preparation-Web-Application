import { useEffect, useState } from "react"
import { Link } from "react-router"
import Header from "../../../ui/Header"
import Waking from "../../../ui/Waking"
import { count, dayInput, errorText, showDay, todayInput } from "../../../ui/text"
import { listPlans, updatePlan } from "../services/interview.api"

const STATUS = { saved: "Saved", applied: "Applied", interview: "Interview", offer: "Offer", closed: "Closed" }
const ORDER = ["interview", "offer", "applied", "saved", "closed"]

/** The next thing with a date: the interview first, then the follow-up. */
const nextStep = (plan) => {
    const today = todayInput()
    if (plan.application?.status === "closed") return ""
    if (dayInput(plan.interviewDate) >= today) return `Interview on ${showDay(plan.interviewDate)}`
    const follow = dayInput(plan.application?.followUpOn)
    if (follow) return follow < today ? `Follow-up was due ${showDay(follow)}` : follow === today ? "Follow up today" : `Follow up on ${showDay(follow)}`
    return ""
}

const Application = ({ plan, onSaved }) => {
    const { application = {} } = plan
    const [form, setForm] = useState({ status: application.status || "saved", company: application.company || "", appliedOn: dayInput(application.appliedOn), followUpOn: dayInput(application.followUpOn), notes: application.notes || "", interviewDate: dayInput(plan.interviewDate) })
    const [message, setMessage] = useState({ text: "" })
    const field = (name) => ({ value: form[name], onChange: (e) => { setForm({ ...form, [name]: e.target.value }); setMessage({ text: "" }) } })

    const save = async (e) => {
        e.preventDefault()
        const { interviewDate, ...details } = form
        try {
            onSaved(plan._id, await updatePlan(plan._id, { application: details, interviewDate }))
            setMessage({ text: "Saved" })
        } catch (err) {
            setMessage({ text: errorText(err, "We couldn’t save that. Please try again."), bad: true })
        }
    }

    const status = application.status || "saved"
    return (
        <details className="app">
            <summary>
                <span className={`badge ${status === "interview" || status === "offer" ? "lit" : ""}`}>{STATUS[status]}</span>
                <span className="wrap" style={{ flex: "1 1 220px", minWidth: 0 }}><span className="strong">{plan.title}</span>{application.company && <span style={{ display: "block", fontSize: 14 }}>{application.company}</span>}</span>
                <span>{nextStep(plan)}</span>
            </summary>
            <form onSubmit={save}>
                <div className="choices">
                    <label className="field">Status<select className="input" {...field("status")}>{Object.entries(STATUS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
                    <label className="field">Company<input className="input" maxLength="120" {...field("company")} /></label>
                    <label className="field">Applied on<input className="input" type="date" {...field("appliedOn")} /></label>
                    <label className="field">Follow up on<input className="input" type="date" {...field("followUpOn")} /></label>
                    <label className="field">Interview on<input className="input" type="date" {...field("interviewDate")} /></label>
                </div>
                <label className="field">Notes<textarea className="input" rows="3" maxLength="2000" placeholder="Who you spoke to, salary, links…" {...field("notes")} /></label>
                <div className="row">
                    <button className="btn btn--dark">Save</button>
                    <Link className="btn btn--line" style={{ borderColor: "var(--wall)" }} to={`/interview/${plan._id}`}>Practice for this job</Link>
                    <span role="status" className="strong" style={message.bad ? { color: "var(--error)" } : undefined}>{message.text}</span>
                </div>
            </form>
        </details>
    )
}

const Applications = () => {
    const [plans, setPlans] = useState(null)
    const [error, setError] = useState("")

    useEffect(() => {
        listPlans().then((d) => setPlans(d.interviewReports)).catch((e) => setError(errorText(e, "We couldn’t load your applications.")))
    }, [])

    const saved = (id, change) => setPlans((all) => all.map((p) => (p._id === id ? { ...p, application: change.application, interviewDate: change.interviewDate } : p)))
    const statusOf = (p) => p.application?.status || "saved"
    const active = plans?.filter((p) => !["saved", "closed"].includes(statusOf(p))).length

    return (
        <>
            <Header />
            <main>
                <section className="wall" style={{ paddingBottom: 28 }}>
                    <h1 className="title">Where you’ve applied</h1>
                    <p className="lead lead--wide">{plans?.length ? `${count(active, "application")} in progress. Open one to change its status or add a note.` : "Every job you prepare for is listed here."}</p>
                </section>
                <section className="floor floor--grow">
                    {error ? <p className="error" role="alert">{error}</p>
                        : !plans ? <Waking />
                            : !plans.length ? <Link className="btn btn--main" to="/">Prepare for a job</Link>
                                : <div className="apps">{[...plans].sort((a, b) => ORDER.indexOf(statusOf(a)) - ORDER.indexOf(statusOf(b))).map((p) => <Application key={p._id} plan={p} onSaved={saved} />)}</div>}
                </section>
            </main>
        </>
    )
}

export default Applications
