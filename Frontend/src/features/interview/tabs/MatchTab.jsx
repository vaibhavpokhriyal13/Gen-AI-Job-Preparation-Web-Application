import { useEffect, useRef, useState } from "react"
import { useOutletContext } from "react-router"
import { ResumeOnWall, Tick } from "../../../ui/art"
import { count, errorText } from "../../../ui/text"
import { updatePlan } from "../services/interview.api"

const PRIORITY = { high: "They require it", medium: "It would help", low: "Nice to have" }

/** Shows the [blanks] in a suggested line so nobody copies them by accident. */
const Blanks = ({ text }) => text.split(/(\[[^\]]+\])/).map((part, k) => (part.startsWith("[") ? <mark key={k}>{part}</mark> : part))

const MatchTab = () => {
    const { id, report, setReport } = useOutletContext()
    const [copied, setCopied] = useState({ index: -1 })
    const [error, setError] = useState("")
    const timer = useRef(null)
    useEffect(() => () => clearTimeout(timer.current), [])

    const { matchScore: score, matchedSkills, skillGaps, addedSkills = [], scoreParts = [] } = report
    const heading = score >= 80 ? "You match this job well" : score >= 60 ? "You match most of this job" : score >= 35 ? "You match part of this job" : "This job is a stretch"

    const copy = async (text, index) => {
        let ok = true
        try { await navigator.clipboard.writeText(text) } catch { ok = false }
        setCopied({ index, ok })
        clearTimeout(timer.current)
        timer.current = setTimeout(() => setCopied({ index: -1 }), 2500)
    }

    const mark = async (name) => {
        setError("")
        try {
            const { addedSkills: saved } = await updatePlan(id, { skill: { name, added: !addedSkills.includes(name) } })
            setReport({ addedSkills: saved })
        } catch (err) {
            setError(errorText(err, "We couldn’t save that. Please try again."))
        }
    }

    return (
        <>
            <div className="wall wall--slim split">
                <section className="words">
                    <h1 className="title">{heading}</h1>
                    <p className="lead lead--wide">{score}% match for {report.title}. {skillGaps.length ? `${count(skillGaps.length, "skill")} in the job description ${skillGaps.length === 1 ? "isn’t" : "aren’t"} in your details.` : "Every skill we found in the job description is in your details."}</p>
                    {matchedSkills.length > 0 && <div className="there"><h2 className="head">Already there</h2><ul className="ticks">{matchedSkills.map((s) => <li key={s}><Tick size={16} />{s}</li>)}</ul></div>}
                    {scoreParts.length > 0 && <details className="count"><summary className="link" style={{ display: "inline-flex", alignItems: "center" }}>How we counted {score}%</summary>
                        <ul className="plain" style={{ padding: 0, maxWidth: 460 }}>{scoreParts.map((p) => <li key={p.key} className="row" style={{ justifyContent: "space-between", gap: "0 20px", padding: "7px 0" }}><span>{p.label} <span className="soft">({p.detail})</span></span><span className="strong">{p.points} of {p.max}</span></li>)}</ul>
                        <p className="soft small" style={{ maxWidth: 460 }}>{scoreParts.reduce((n, p) => n + p.max, 0) < 100 && "Parts we couldn’t measure are left out, and the rest is scaled to 100. "}This is a simple count, not a prediction. The same resume always gets the same score for this job.</p>
                    </details>}
                </section>
                {skillGaps.length > 0 && <ResumeOnWall slots={skillGaps.map((g) => ({ skill: g.skill, added: addedSkills.includes(g.skill) }))} />}
            </div>
            <section className="floor floor--grow">
                {skillGaps.length > 0 && <>
                    <div className="row" style={{ justifyContent: "space-between" }}><h2 className="head">Lines you could add</h2><p className="soft" role="status">{addedSkills.length} of {skillGaps.length} added</p></div>
                    <p className="soft" style={{ marginBottom: 14 }}>Only use a line if you have really done it. Fill in the parts in brackets with your own details.</p>
                    {error && <p className="error" role="alert" style={{ marginBottom: 12 }}>{error}</p>}
                    <div className="sheet lines">{skillGaps.map((g, k) => {
                        const added = addedSkills.includes(g.skill)
                        return (
                            <div key={g.skill}>
                                <div style={{ flex: "0 0 160px" }} className="wrap"><strong className="strong" style={{ fontSize: 17 }}>{g.skill}</strong><span className="small soft" style={{ display: "block" }}>{PRIORITY[g.severity]}</span></div>
                                <div style={{ flex: "1 1 320px", minWidth: 0 }}><p style={{ fontSize: 17 }}><Blanks text={g.bulletFix || `Worked on ${g.skill} for [which project], so that [what changed].`} /></p>{g.advice && <p className="soft" style={{ marginTop: 4 }}><span className="strong">Not done it yet?</span> {g.advice}</p>}</div>
                                <div className="row" style={{ gap: 8 }}>
                                    <button type="button" className="btn btn--line btn--small" style={{ minWidth: 104 }} onClick={() => copy(g.bulletFix || `Worked on ${g.skill} for [which project], so that [what changed].`, k)}><span aria-live="polite">{copied.index === k ? (copied.ok ? "Copied" : "Couldn’t copy") : "Copy"}</span></button>
                                    <button type="button" className={`btn btn--small ${added ? "btn--main" : "btn--dark"}`} style={{ minWidth: 124 }} aria-pressed={added} aria-label={`${g.skill} is on my resume`} onClick={() => mark(g.skill)}>{added ? "Added" : "Mark added"}</button>
                                </div>
                            </div>
                        )
                    })}</div>
                    {addedSkills.length > 0 && <p className="soft" style={{ marginTop: 14 }}>To see your new score, make a new plan with your updated resume and the same job description.</p>}
                </>}
            </section>
        </>
    )
}

export default MatchTab
