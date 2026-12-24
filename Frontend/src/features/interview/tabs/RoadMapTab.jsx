import { useState } from "react"
import { useOutletContext } from "react-router"
import { DayLamp } from "../../../ui/art"
import { count, dayInput, errorText, showDay, todayInput } from "../../../ui/text"
import { fitPlanToDate, updatePlan } from "../services/interview.api"

const RoadMapTab = () => {
    const { id, report, setReport } = useOutletContext()
    const { preparationPlan: plan, doneTasks = [], interviewDate } = report
    const isDone = (d, t) => doneTasks.includes(`${d}-${t}`)
    const isFull = (d) => plan[d].tasks.every((_, t) => isDone(d, t))
    const firstOpen = plan.findIndex((_, d) => !isFull(d))
    const [day, setDay] = useState(Math.max(firstOpen, 0))
    const [date, setDate] = useState(dayInput(interviewDate))
    const [busy, setBusy] = useState(false)
    const [error, setError] = useState("")

    const lit = plan.filter((_, d) => isFull(d)).length
    const current = plan[Math.min(day, plan.length - 1)]
    const left = current ? current.tasks.filter((_, t) => !isDone(day, t)).length : 0

    const tick = async (task) => {
        const done = !isDone(day, task)
        const key = `${day}-${task}`
        const change = (on) => (on ? [...new Set([...doneTasks, key])] : doneTasks.filter((k) => k !== key))
        setError("")
        setReport({ doneTasks: change(done) }) // the lamp reacts at once
        try {
            setReport({ doneTasks: (await updatePlan(id, { task: { id: key, done } })).doneTasks })
        } catch (err) {
            setReport({ doneTasks })
            setError(errorText(err, "We couldn’t save that task. Please try again."))
        }
    }

    const refit = async (e) => {
        e.preventDefault()
        if (busy) return
        if (!date) return setError("Choose the interview date first.")
        if (doneTasks.length && !window.confirm("This writes a new road map and clears the tasks you’ve ticked. Continue?")) return
        setBusy(true)
        setError("")
        try {
            setReport(await fitPlanToDate(id, date))
            setDay(0)
        } catch (err) {
            setError(errorText(err, "We couldn’t write a new plan. Please try again."))
        } finally {
            setBusy(false)
        }
    }

    return (
        <>
            <div className="wall row" style={{ justifyContent: "space-between", alignItems: "flex-end", paddingBottom: 28 }}>
                <h1 className="title">Light one lamp a day</h1>
                <p role="status" className="soft" style={{ fontSize: 18 }}>{lit === plan.length ? "Every lamp is lit" : `${lit} of ${plan.length} lamps lit`}{interviewDate ? `. Interview on ${showDay(interviewDate)}` : ""}</p>
            </div>
            <div className="lamps" role="group" aria-label="Days">{plan.map((d, k) => (
                <button key={k} type="button" aria-pressed={k === day} aria-label={`Day ${k + 1}, ${d.focus}${isFull(k) ? ", done" : ""}`} onClick={() => setDay(k)}>
                    <DayLamp lit={isFull(k)} />
                    <span><strong className="strong"><span className="wide">Day </span>{k + 1}</strong>{plan.length <= 8 && <em className="wide">{d.focus}</em>}</span>
                </button>
            ))}</div>
            <section className="floor floor--grow" style={{ paddingTop: 0 }}>
                {current && <div className="sheet" style={{ borderRadius: "0 0 16px 16px", display: "flex", flexWrap: "wrap", gap: "16px 48px" }}>
                    <div style={{ flex: "1 1 240px", minWidth: 0 }}><p className="soft">Day {day + 1}</p><h2 className="title title--small">{current.focus}</h2><p className="soft" style={{ marginTop: 10 }}>{left ? `${count(left, "task")} left to light this lamp.` : "Done. This lamp is lit."}</p></div>
                    <div style={{ flex: "2 1 380px", minWidth: 0 }}>{current.tasks.map((t, k) => (
                        <label key={k} className="check" style={{ minHeight: 52, padding: "6px 0", fontSize: 17 }}><input type="checkbox" checked={isDone(day, k)} onChange={() => tick(k)} /><span style={isDone(day, k) ? { textDecoration: "line-through", textDecorationColor: "var(--line)" } : undefined}>{t}</span></label>))}</div>
                </div>}
                <p className="error" role="alert" style={{ marginTop: error ? 16 : 0 }}>{error}</p>
                <form className="row refit" onSubmit={refit} style={{ marginTop: 24, alignItems: "flex-end", gap: "12px 16px" }}>
                    <label className="field">Interview date<input className="input" type="date" min={todayInput()} value={date} disabled={busy} onChange={(e) => { setDate(e.target.value); setError("") }} /></label>
                    <button className="btn btn--line" aria-busy={busy} style={{ minHeight: 50 }}>{busy ? "Writing your new plan…" : "Fit the plan to this date"}</button>
                    <span className="soft" style={{ paddingBottom: 12 }}>Up to 14 days.</span>
                </form>
            </section>
        </>
    )
}

export default RoadMapTab
