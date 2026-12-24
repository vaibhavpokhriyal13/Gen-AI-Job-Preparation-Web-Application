import { useEffect, useState } from "react"
import { Link, useOutletContext, useSearchParams } from "react-router"
import { InterviewRoom, Mic } from "../../../ui/art"
import { canDictate, canSpeak, speak, stopSpeaking, useDictation } from "../../../ui/speech"
import { errorText, showDate } from "../../../ui/text"
import { sendReply, startInterview } from "../services/interview.api"

const CHOICES = [
    ["focus", "What kind of interview?", [["mixed", "A mix"], ["technical", "Technical"], ["behavioral", "Behavioral"], ["hr", "First call with HR"]]],
    ["difficulty", "How tough?", [["easy", "Friendly"], ["medium", "Typical"], ["hard", "Demanding"]]],
    ["maxTurns", "How long?", [[4, "4 questions"], [6, "6 questions"], [8, "8 questions"]]]
]

const Transcript = ({ messages }) => (
    <ol className="talk">{messages.map((m, k) => <li key={k}><span className="strong">{m.role === "ai" ? "Interviewer" : "You"}</span><p className="soft wrap">{m.text}</p></li>)}</ol>
)

const Setup = ({ report, past, onStart }) => {
    const [form, setForm] = useState({ focus: "mixed", difficulty: "medium", maxTurns: 4 })
    const [busy, setBusy] = useState(false)
    const [error, setError] = useState("")

    const start = async (e) => {
        e.preventDefault()
        if (busy) return
        setBusy(true)
        setError("")
        try {
            onStart(await startInterview(report._id, form))
        } catch (err) {
            setError(errorText(err, "We couldn’t start the interview. Please try again."))
            setBusy(false)
        }
    }

    return (
        <>
            <div className="wall wall--grow split">
                <section className="words" style={{ flexBasis: 480 }}>
                    <h1 className="title">Your interviewer is ready</h1>
                    <p className="lead">A practice interview for {report.title}. Each question follows from what you say, and you get honest feedback at the end.</p>
                    {past.length > 0 && <>
                        <h2 className="head" style={{ marginTop: 32 }}>Earlier interviews</h2>
                        <ul className="plans" style={{ padding: 0 }}>{past.slice(0, 4).map((s) => (
                            <li key={s._id}><Link to={`?past=${s._id}`}><span><span className="strong">{s.verdict.decision}</span><span className="small soft" style={{ display: "block" }}>{showDate(s.updatedAt)}</span></span><span className="soft small"><strong style={{ color: "var(--text)" }}>{s.verdict.overallScore}</strong> of 100</span></Link></li>))}</ul>
                    </>}
                </section>
                <InterviewRoom them you={false} />
            </div>
            <div className="floor" style={{ paddingTop: 48 }}>
                <form className="sheet" onSubmit={start}>
                    <div className="choices">
                        {CHOICES.map(([name, label, options]) => (
                            <label className="field" key={name}>{label}
                                <select className="input" value={form[name]} disabled={busy} onChange={(e) => setForm({ ...form, [name]: name === "maxTurns" ? Number(e.target.value) : e.target.value })}>{options.map(([value, text]) => <option key={value} value={value}>{text}</option>)}</select>
                            </label>
                        ))}
                    </div>
                    <div className="row" style={{ marginTop: 22, gap: "10px 20px" }}>
                        <button className="btn btn--dark btn--big" aria-busy={busy}>{busy ? "Your interviewer is sitting down…" : "Start the interview"}</button>
                        <span role="alert" className="error">{error}</span>
                    </div>
                </form>
            </div>
        </>
    )
}

const Talking = ({ session, hint, onReply }) => {
    const [reply, setReply] = useState("")
    const [thinking, setThinking] = useState(false)
    const [voice, setVoice] = useState(true)
    const [error, setError] = useState("")
    const mic = useDictation(reply, setReply)

    const { messages, turn, maxTurns } = session
    const asked = messages.at(-1)
    const lastAnswer = messages.at(-2)?.text

    useEffect(() => {
        if (voice) speak(asked.text)
        return stopSpeaking
        // Speaks once per question, not when the voice switch changes
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [asked.text])

    const send = async (e) => {
        e.preventDefault()
        if (thinking) return
        if (!reply.trim()) return setError("Say or type an answer first.")
        mic.stop()
        stopSpeaking()
        setError("")
        setThinking(true)
        try {
            const answer = await sendReply(session._id, reply)
            setReply("")
            onReply(answer)
        } catch (err) {
            // Your answer stays in the box, so nothing has to be typed again
            setError(errorText(err, "That didn’t go through. Please send it again."))
        } finally {
            setThinking(false)
        }
    }

    const problem = error || mic.problem
    return (
        <>
            <div className="wall wall--grow split">
                <section className="words" style={{ flexBasis: 480 }}>
                    <div className="row soft" style={{ gap: 14 }}><span>Question {turn} of {maxTurns}</span><span className="bars" aria-hidden="true">{Array.from({ length: maxTurns }, (_, k) => <span key={k} className={k < turn ? "on" : ""} style={{ width: 28 }} />)}</span></div>
                    <div aria-live="polite">
                        {asked.text !== asked.question && <p className="lead">{asked.text.replace(asked.question, "").trim()}</p>}
                        <h1 className="title" style={{ marginTop: 14, fontSize: "clamp(30px, 3.6vw, 50px)", lineHeight: 1.14, maxWidth: "16em" }}>{asked.question || asked.text}</h1>
                    </div>
                    {hint && <p className="lead" style={{ fontSize: 17 }}>{hint}</p>}
                    {lastAnswer && <details style={{ marginTop: 14, maxWidth: "40em" }}><summary className="link" style={{ display: "inline-flex", alignItems: "center" }}>Show my last answer</summary><p className="soft wrap">{lastAnswer}</p></details>}
                </section>
                <InterviewRoom them={!mic.listening} you={mic.listening} />
            </div>
            <div className="floor" style={{ paddingTop: 48 }}>
                <form className="sheet" onSubmit={send} style={{ paddingBlock: 20 }}>
                    <div className="row" style={{ justifyContent: "space-between", minHeight: 32 }}>
                        <label className="head" htmlFor="reply">Your answer</label>
                        <span className={problem ? "error row" : "soft strong row"} role={problem ? "alert" : "status"}>
                            {mic.listening && <span className="voice" aria-hidden="true">{[10, 18, 26, 14, 22, 28, 16, 24, 12, 20].map((h, k) => <span key={k} style={{ height: h, animationDelay: `-${k * 0.17}s` }} />)}</span>}
                            {problem || (thinking ? (turn === maxTurns ? "Writing your feedback…" : "Reading your answer…") : mic.listening ? "Listening" : "Your turn")}
                        </span>
                    </div>
                    <textarea className="input" id="reply" rows="3" maxLength="5000" value={reply} readOnly={thinking} onChange={(e) => { setReply(e.target.value); setError("") }} placeholder={canDictate ? "Press Speak, or type here…" : "Type your answer here…"} style={{ margin: "10px 0 14px", fontSize: 18 }} />
                    <div className="row">
                        <button className="btn btn--dark grow" aria-busy={thinking}>{thinking ? "Sending…" : "Send answer"}</button>
                        {canDictate && <button type="button" className="btn btn--line grow" aria-pressed={mic.listening} disabled={thinking} onClick={mic.toggle}><Mic />{mic.listening ? "Stop" : "Speak"}</button>}
                        {canSpeak && <button type="button" className="switch" role="switch" aria-checked={voice} onClick={() => { if (voice) stopSpeaking(); else speak(asked.text); setVoice(!voice) }}>Interviewer voice<i aria-hidden="true" /></button>}
                    </div>
                </form>
            </div>
        </>
    )
}

const Verdict = ({ report, session, onAgain }) => {
    const v = session.verdict
    const scores = [["Overall", v.overallScore, 100], ["Technical depth", v.technicalDepth, 10], ["Communication", v.communication, 10], ["Problem solving", v.problemSolving, 10]]
    return (
        <>
            <section className="wall wall--grow split">
                <div className="verdict">
                    <div><p className="soft">{report.title}, {showDate(session.updatedAt)}</p><h1 className="title title--big" style={{ marginTop: 10 }}>{v.decision}</h1><p className="lead">{v.summary}</p></div>
                    <dl className="scores">{scores.map(([name, value, of]) => <div key={name}><dt>{name}</dt><dd>{value}<span> of {of}</span></dd></div>)}</dl>
                    <div className="two ruled">
                        <div><h2 className="head">Keep doing</h2><ul>{v.strengths.map((s) => <li key={s}>{s}</li>)}</ul></div>
                        <div><h2 className="head">Work on next</h2><ul>{v.growthAreas.map((s) => <li key={s}>{s}</li>)}</ul></div>
                    </div>
                </div>
                <InterviewRoom them you />
            </section>
            <section className="floor" style={{ paddingTop: 56 }}>
                <div className="row"><button type="button" className="btn btn--main" onClick={onAgain}>Interview me again</button><Link className="btn btn--line" to="questions">Practice single questions</Link></div>
                <details style={{ marginTop: 20 }}><summary className="link" style={{ display: "inline-flex", alignItems: "center" }}>Read the whole conversation</summary><Transcript messages={session.messages} /></details>
            </section>
        </>
    )
}

const LiveTab = () => {
    const { report, sessions, setPlan } = useOutletContext()
    const [params, setParams] = useSearchParams()
    const [hint, setHint] = useState("")

    const past = sessions.filter((s) => s.status === "done" && s.verdict)
    const active = sessions.find((s) => s.status === "active")
    const chosen = past.find((s) => s._id === params.get("past"))

    const keep = ({ session, hint: next }) => {
        setHint(next)
        setPlan((plan) => ({ sessions: [session, ...plan.sessions.filter((s) => s._id !== session._id && s.status !== "active")] }))
        if (session.status === "done") setParams({ past: session._id }, { replace: true })
    }

    if (chosen) return <Verdict report={report} session={chosen} onAgain={() => setParams({})} />
    if (active) return <Talking session={active} hint={hint} onReply={keep} />
    return <Setup report={report} past={past} onStart={keep} />
}

export default LiveTab
