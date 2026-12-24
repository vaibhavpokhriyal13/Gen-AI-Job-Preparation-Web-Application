import { useCallback, useEffect, useMemo, useState } from "react"
import { useOutletContext } from "react-router"
import { PitchChair } from "../../../ui/art"
import Waking from "../../../ui/Waking"
import { canSpeak, stopSpeaking, useVoice } from "../../../ui/speech"
import { errorText } from "../../../ui/text"
import { getPitch } from "../services/interview.api"

const LIMIT = 60

/** Split into sentences, each with the second it should start, at an even speaking pace. */
const pace = (pitch) => {
    // A full stop inside "4.1" doesn't end a sentence
    const sentences = (pitch.match(/[^.!?]+(?:[.!?](?!\s|$)[^.!?]*)*[.!?]*["”]?\s*/g) || [pitch]).map((s) => s.trim()).filter(Boolean)
    const words = sentences.map((s) => s.split(/\s+/).length)
    const total = words.reduce((a, b) => a + b, 0)
    const seconds = Math.min(LIMIT, total / 2.4)
    return sentences.map((text, k) => ({ text, start: (words.slice(0, k).reduce((a, b) => a + b, 0) / total) * seconds }))
}

const PitchTab = () => {
    const { id, report, setReport } = useOutletContext()
    const pitch = report.elevatorPitch?.pitch ? report.elevatorPitch : null
    const [busy, setBusy] = useState(false)
    const [error, setError] = useState("")
    const [time, setTime] = useState(0)
    const [running, setRunning] = useState(false)
    const voice = useVoice()

    const load = useCallback((fresh) => getPitch(id, fresh)
        .then((d) => { setReport({ elevatorPitch: d.pitchData }); setTime(0) })
        .catch((e) => setError(errorText(e, "We couldn’t write your pitch. Please try again.")))
        .finally(() => setBusy(false)), [id, setReport])

    const write = () => {
        stopSpeaking()
        setRunning(false)
        setError("")
        setBusy(true)
        load(Boolean(pitch))
    }

    useEffect(() => {
        if (!running) return
        const began = Date.now() - time * 1000
        const timer = setInterval(() => {
            const now = Math.min(LIMIT, Math.floor((Date.now() - began) / 1000))
            setTime(now)
            if (now >= LIMIT) setRunning(false)
        }, 250)
        return () => clearInterval(timer)
        // The clock starts from the time it was paused at, and only when "running" changes
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [running])

    const lines = useMemo(() => (pitch ? pace(pitch.pitch) : []), [pitch])

    if (!pitch) {
        return (
            <div className="center">
                <h1 className="title">“Tell me about yourself”</h1>
                <p className="lead" style={{ margin: 0 }}>It’s often the first question. We’ll write you a one-minute answer from your own details, then you can rehearse it against the clock.</p>
                {error && <p className="error" role="alert">{error}</p>}
                <button type="button" className="btn btn--main btn--big" aria-busy={busy} disabled={busy} onClick={write}>{busy ? "Writing your pitch…" : "Write my pitch"}</button>
                {busy && <Waking>This takes a few seconds.</Waking>}
            </div>
        )
    }

    const over = time >= LIMIT
    const now = lines.reduce((at, l, k) => (time >= l.start ? k : at), 0)
    const points = pitch.keyKeywords || []
    const toggle = () => {
        stopSpeaking()
        if (over) setTime(0)
        setRunning(!running)
    }

    return (
        <>
            <div className="wall wall--grow split">
                <section className="words" style={{ flex: "4 1 520px" }}>
                    <h1 className="head">“Tell me about yourself”</h1>
                    <p className="script">{lines.map((l, k) => <span key={k} style={{ color: over || (!time && !running) || k === now ? "var(--text)" : "#94ada1" }}>{l.text} </span>)}</p>
                    {pitch.check && <p className="note" style={{ marginTop: 18, maxWidth: "44em" }}>{pitch.check}</p>}
                </section>
                <PitchChair lit={!over} />
            </div>
            <section className="floor first" aria-label="Rehearsal">
                <div className="row" style={{ gap: "16px 40px" }}>
                    <p style={{ minWidth: 172 }}><span className="timer" role="timer">{LIMIT - time}</span><span className="soft"> seconds left</span></p>
                    <div className="row">
                        <button type="button" className="btn btn--main" style={{ minWidth: 168 }} disabled={busy} onClick={toggle}>{running ? "Pause" : over ? "Rehearse again" : time ? "Keep going" : "Start rehearsal"}</button>
                        <button type="button" className="btn btn--line" disabled={!time} onClick={() => { setRunning(false); setTime(0) }}>Start over</button>
                        {canSpeak && <button type="button" className="btn btn--line" onClick={() => { setRunning(false); if (voice.speaking) stopSpeaking(); else voice.say(pitch.pitch) }}>{voice.speaking ? "Stop listening" : "Listen"}</button>}
                        <button type="button" className="btn btn--line" aria-busy={busy} disabled={busy} onClick={write}>{busy ? "Writing…" : "Write a new one"}</button>
                    </div>
                </div>
                {error && <p className="error" role="alert" style={{ marginTop: 14 }}>{error}</p>}
                <div className="meter" aria-hidden="true" style={{ margin: "24px 0 22px" }}><span style={{ width: `${(time / LIMIT) * 100}%` }} /></div>
                {points.length > 0 && <div className="row" style={{ gap: "6px 28px" }}><h2 className="strong" style={{ fontSize: 17 }}>Points to hit</h2>{points.map((p, k) => {
                    const hit = over || (time > 0 && now >= Math.floor((k * lines.length) / points.length))
                    return <span key={p} className="row" style={{ gap: 9, flexWrap: "nowrap" }}><span aria-hidden="true" style={{ flex: "none", width: 10, height: 10, borderRadius: 5, border: "2px solid var(--lilac)", background: hit ? "var(--lilac)" : "transparent" }} />{p}</span>
                })}</div>}
            </section>
        </>
    )
}

export default PitchTab
