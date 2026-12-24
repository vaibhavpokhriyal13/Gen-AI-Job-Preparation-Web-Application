import { useState } from "react"
import { useOutletContext, useSearchParams } from "react-router"
import { CardBoard, Mic, Tick } from "../../../ui/art"
import { canDictate, canSpeak, stopSpeaking, useDictation, useVoice } from "../../../ui/speech"
import { count, errorText } from "../../../ui/text"
import { practice } from "../services/interview.api"

const STAR = [["hasSituation", "situation"], ["hasTask", "task"], ["hasAction", "action"], ["hasResult", "result"]]

const Feedback = ({ evaluation: e }) => {
    const missing = STAR.filter(([key]) => !e.starCheck?.[key]).map(([, name]) => name)
    return (
        <div className="note" role="status" style={{ marginTop: 20, display: "grid", gap: 8 }}>
            <p><strong>{e.score} of 10.</strong> {e.summary}</p>
            {e.strengths?.length > 0 && <p><strong>What worked:</strong> {e.strengths.join(". ")}</p>}
            {e.improvements?.length > 0 && <p><strong>Next time:</strong> {e.improvements.join(". ")}</p>}
            {missing.length > 0 && missing.length < 4 && <p><strong>Missing from the story:</strong> {missing.join(", ")}</p>}
            {e.fillerWords?.count > 0 && <p><strong>Filler words:</strong> {e.fillerWords.count} ({e.fillerWords.detected.join(", ")})</p>}
        </div>
    )
}

/** Remounted for every question, so the text box always belongs to the question above it. */
const Desk = ({ item, kind, index, attempts, onAttempt, planId }) => {
    const last = attempts.at(-1)
    const [text, setText] = useState(last?.answer || "")
    const [busy, setBusy] = useState(false)
    const [error, setError] = useState("")
    const mic = useDictation(text, setText)
    const voice = useVoice()
    const words = text.trim() ? text.trim().split(/\s+/).length : 0
    const problem = error || mic.problem

    const check = async (e) => {
        e.preventDefault()
        if (busy) return
        if (!words) return setError("Write or say a few words first.")
        mic.stop()
        setBusy(true)
        setError("")
        try {
            onAttempt((await practice(planId, { kind, index, answer: text })).attempt)
        } catch (err) {
            setError(errorText(err, "We couldn’t check your answer. Please try again."))
        } finally {
            setBusy(false)
        }
    }

    return (
        <article className="sheet">
            <h2 className="title title--small">{item.question}</h2>
            {canSpeak && <button type="button" className="link" onClick={() => (voice.speaking ? stopSpeaking() : voice.say(item.question))}>{voice.speaking ? "Stop reading" : "Hear the question"}</button>}
            <div className="work">
            <div>
                <h3>Why they ask</h3><p>{item.intention}</p>
                <h3>How to answer</h3><p style={{ maxWidth: "44em" }}>{item.answer}</p>
            </div>
            <div>
            <form onSubmit={check}>
                <label className="head" htmlFor="practice">Practice your answer</label>
                <textarea className="input" id="practice" rows="5" maxLength="5000" value={text} readOnly={busy} onChange={(e) => { setText(e.target.value); setError("") }} placeholder="Say it in your own words…" style={{ margin: "8px 0 12px", fontSize: 17 }} />
                <div className="row" style={{ gap: "10px 12px" }}>
                    <button className="btn btn--dark" aria-busy={busy}>{busy ? "Reading your answer…" : "Get feedback"}</button>
                    {canDictate && <button type="button" className="btn btn--line" aria-pressed={mic.listening} disabled={busy} onClick={mic.toggle}><Mic />{mic.listening ? "Stop" : "Speak"}</button>}
                    <span role={problem ? "alert" : undefined} className={problem ? "error" : "soft strong"}>{problem || (mic.listening ? "Listening…" : count(words, "word"))}</span>
                </div>
            </form>
            {last && <Feedback key={last._id} evaluation={last.evaluation} />}
            {attempts.length > 1 && <p className="soft" style={{ marginTop: 12 }}>Your scores so far: {attempts.map((a) => a.score).join(", ")}</p>}
            </div>
            </div>
        </article>
    )
}

const QuestionsTab = () => {
    const { id, report, attempts, setPlan } = useOutletContext()
    const [params, setParams] = useSearchParams()
    const kind = params.get("type") === "behavioral" ? "behavioral" : "technical"
    const lists = { technical: report.technicalQuestion, behavioral: report.behavioralQuestion }
    const list = lists[kind]
    const index = Math.min(Math.max((Number(params.get("question")) || 1) - 1, 0), Math.max(list.length - 1, 0))
    const triesFor = (k, i) => attempts.filter((a) => a.kind === k && a.index === i)
    const total = lists.technical.length + lists.behavioral.length
    const done = new Set(attempts.map((a) => `${a.kind}-${a.index}`)).size
    const show = (type, question = 1) => setParams({ type, question }, { replace: true, preventScrollReset: true })

    return (
        <>
            <div className="wall wall--slim split">
                <div className="words row" style={{ flexBasis: 340, gap: "16px 32px" }}>
                    <h1 className="title">What they may ask</h1>
                    <div className="toggle" role="group" aria-label="Question type">
                        <button type="button" aria-pressed={kind === "technical"} onClick={() => show("technical")}>Technical</button>
                        <button type="button" aria-pressed={kind === "behavioral"} onClick={() => show("behavioral")}>Behavioral</button>
                    </div>
                </div>
                <CardBoard current={`${kind}-${index}`} rows={["technical", "behavioral"].map((k) => lists[k].map((_, i) => ({ id: `${k}-${i}`, done: triesFor(k, i).length > 0 })))} />
            </div>
            <div className="floor floor--grow desk">
                <section className="side" aria-label="Questions">
                    <div className="list">{list.map((q, i) => {
                        const last = triesFor(kind, i).at(-1)
                        return (
                            <button key={i} type="button" className="q" aria-pressed={i === index} onClick={() => show(kind, i + 1)}>
                                <span>{q.question}</span>
                                {last && <span className="row" style={{ flexWrap: "nowrap", gap: 6 }}><span className="small">{last.score}/10</span><Tick label="Practiced" /></span>}
                            </button>
                        )
                    })}</div>
                    <p className="soft" role="status" style={{ margin: "12px 16px 0" }}>{done} of {total} practiced</p>
                </section>
                {list[index] && <Desk key={`${kind}-${index}`} planId={id} item={list[index]} kind={kind} index={index} attempts={triesFor(kind, index)} onAttempt={(attempt) => setPlan((plan) => ({ attempts: [...plan.attempts, attempt] }))} />}
            </div>
        </>
    )
}

export default QuestionsTab
