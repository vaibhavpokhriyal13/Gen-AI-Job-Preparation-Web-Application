import { useEffect, useRef, useState } from "react"
import { Link, useNavigate } from "react-router"
import Header from "../../../ui/Header"
import { Lobby, Cross } from "../../../ui/art"
import { errorText, showDate, todayInput } from "../../../ui/text"
import { createPlan, deletePlan, deleteSavedResume, getSavedResume, listPlans } from "../services/interview.api"

const MAX_JOB = 20000
const MAX_FILE = 3 * 1024 * 1024 // must match the backend limit
const STEPS = ["Reading the job description…", "Reading about you…", "Finding your skill gaps…", "Writing your questions…", "Planning your days…"]

const Home = () => {
    const navigate = useNavigate()
    const [plans, setPlans] = useState([])
    const [plansError, setPlansError] = useState("")
    const [saved, setSaved] = useState(null)
    const [job, setJob] = useState("")
    const [about, setAbout] = useState("")
    const [date, setDate] = useState("")
    const [file, setFile] = useState(null)
    const [keep, setKeep] = useState(true)
    const [over, setOver] = useState(false)
    const [error, setError] = useState("")
    const [step, setStep] = useState(0) // 0 = not started
    const [ready, setReady] = useState(false)
    const jobField = useRef(null)

    useEffect(() => {
        listPlans().then((d) => setPlans(d.interviewReports)).catch((e) => setPlansError(errorText(e, "We couldn’t load your earlier plans.")))
        getSavedResume().then((d) => setSaved(d.savedResume)).catch(() => {}) // you can still upload one
    }, [])

    const busy = step > 0
    useEffect(() => {
        if (!busy) return
        const timer = setInterval(() => setStep((s) => Math.min(s + 1, STEPS.length)), 6000)
        return () => clearInterval(timer)
    }, [busy])

    const hasJob = Boolean(job.trim())
    const hasPerson = Boolean(file || saved || about.trim())
    const note = ready ? "Your interviewer is ready for you."
        : busy ? STEPS[step - 1]
            : !hasJob ? "Paste the job description to begin."
                : !hasPerson ? "Now add your resume or a few lines about you."
                    : "Everything is here. Preparing takes about a minute."

    const choose = (chosen) => {
        if (!chosen) return
        if (chosen.type !== "application/pdf" && !/\.pdf$/i.test(chosen.name)) return setError("Upload your resume as a PDF.")
        if (chosen.size > MAX_FILE) return setError("Your resume must be 3 MB or smaller.")
        setError("")
        setFile(chosen)
    }

    const prepare = async (e) => {
        e.preventDefault()
        if (busy) return
        if (!hasJob || !hasPerson) {
            setError(note)
            if (!hasJob) jobField.current?.focus()
            return
        }
        setError("")
        setStep(1)
        try {
            const { interviewReport } = await createPlan({ jobDescription: job, selfDescription: about, interviewDate: date, resumeFile: file, saveResume: keep, useSavedResume: !file && Boolean(saved) })
            setReady(true)
            // A moment to see the door open
            setTimeout(() => navigate(`/interview/${interviewReport._id}`), 700)
        } catch (err) {
            setError(errorText(err, "We couldn’t prepare your interview. Please try again."))
            setStep(0)
        }
    }

    const forgetResume = async () => {
        try {
            await deleteSavedResume()
            setSaved(null)
        } catch (err) {
            setError(errorText(err, "We couldn’t remove your saved resume."))
        }
    }

    const remove = async (plan) => {
        if (!window.confirm(`Delete “${plan.title}” with all its answers and feedback? This can’t be undone.`)) return
        try {
            await deletePlan(plan._id)
            setPlans((all) => all.filter((p) => p._id !== plan._id))
        } catch (err) {
            setPlansError(errorText(err, "We couldn’t delete that plan. Please try again."))
        }
    }

    return (
        <>
            <Header />
            <main>
                <div className={`lobby ${plans.length ? "lobby--more" : ""}`}>
                    <section className="words">
                        <div>
                            <h1 className="title title--big">Take a seat. Let’s rehearse.</h1>
                            <p className="lead">Add the job and a little about you. When the door opens, your interviewer is ready.</p>
                        </div>
                        <Lobby lamp={hasJob} open={ready} />
                    </section>
                    <form className="sheet" onSubmit={prepare} aria-label="Your interview">
                        <div className="row" style={{ justifyContent: "space-between" }}>
                            <label className="head" htmlFor="job">Job description</label>
                            {job.length > MAX_JOB * 0.8 && <span className="small soft">{job.length.toLocaleString()} of {MAX_JOB.toLocaleString()}</span>}
                        </div>
                        <textarea ref={jobField} className="input" id="job" rows="7" maxLength={MAX_JOB} value={job} disabled={busy} onChange={(e) => { setJob(e.target.value); setError("") }} placeholder="Paste the full job description…" />

                        <div className="about"><h2 className="head">About you</h2>
                        <p className="soft">Add your resume, write a few lines, or do both.</p></div>
                        <div style={{ display: "flex", flexWrap: "wrap", gap: 12 }}>
                            <label className={`file ${over ? "over" : ""}`} onDragOver={(e) => { e.preventDefault(); setOver(true) }} onDragLeave={() => setOver(false)} onDrop={(e) => { e.preventDefault(); setOver(false); if (!busy) choose(e.dataTransfer.files?.[0]) }}>
                                <input className="hide" type="file" accept="application/pdf,.pdf" disabled={busy} onChange={(e) => { choose(e.target.files[0]); e.target.value = "" }} />
                                <svg aria-hidden="true" width="22" height="22" viewBox="0 0 22 22" fill="none" stroke="#5b3fa8" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M11 14V3M6.5 7.5L11 3l4.5 4.5M3 14v5h16v-5" /></svg>
                                <span className="strong wrap">{file?.name || saved?.fileName || "Upload your resume"}</span>
                                <span className="small soft">{file || saved ? "Choose a different PDF" : "PDF, up to 3 MB"}</span>
                            </label>
                            <div style={{ flex: "2 1 220px", minWidth: 0 }}>
                                <label className="hide" htmlFor="about">A few lines about you</label>
                                <textarea className="input" id="about" maxLength={MAX_JOB} value={about} disabled={busy} onChange={(e) => { setAbout(e.target.value); setError("") }} placeholder="Years of experience, main skills, recent work…" style={{ height: "100%", minHeight: 96, marginTop: 0 }} />
                            </div>
                        </div>
                        {file
                            ? <div className="row" style={{ justifyContent: "space-between" }}>
                                <label className="check"><input type="checkbox" checked={keep} onChange={(e) => setKeep(e.target.checked)} />Keep this resume for next time</label>
                                <button type="button" className="link" onClick={() => setFile(null)}>Remove file</button>
                            </div>
                            : saved && <div className="row" style={{ justifyContent: "space-between" }}>
                                <span className="soft">Saved {showDate(saved.savedAt)}</span>
                                <button type="button" className="link" onClick={forgetResume}>Forget this resume</button>
                            </div>}

                        <div className="go">
                        <label className="field">Interview date <span className="soft" style={{ fontWeight: 400 }}>(optional)</span>
                            <input className="input" type="date" min={todayInput()} value={date} disabled={busy} onChange={(e) => setDate(e.target.value)} />
                        </label>

                        <div><p role={error ? "alert" : "status"} className={error ? "error" : "strong soft"} style={{ marginBottom: 6 }}>{error || note}</p>
                        <button className="btn btn--main btn--big" aria-busy={busy} style={{ width: "100%" }}>{ready ? "Walk in" : busy ? "Preparing…" : "Prepare my interview"}</button></div>
                        </div>
                        {busy && <div className="bars" aria-hidden="true" style={{ marginTop: 12 }}>{STEPS.map((s, k) => <span key={s} className={ready || k < step ? "on" : ""} />)}</div>}
                    </form>
                </div>
                <section className="floor floor--grow">
                    <h2 className="head">Your rehearsals</h2>
                    {plansError && <p className="error" role="alert">{plansError}</p>}
                    {plans.length
                        ? <ul className="plans">{plans.map((p) => (
                            <li key={p._id}>
                                <Link to={`/interview/${p._id}`}>
                                    <span className="wrap"><span className="strong">{p.title}</span><span className="small soft" style={{ display: "block" }}>{[p.application?.company, showDate(p.createdAt)].filter(Boolean).join(", ")}</span></span>
                                    <span className="small soft" style={{ whiteSpace: "nowrap" }}><strong style={{ color: "var(--text)" }}>{p.matchScore}%</strong> match</span>
                                </Link>
                                <button type="button" className="icon-btn" aria-label={`Delete ${p.title}`} onClick={() => remove(p)}><Cross /></button>
                            </li>))}</ul>
                        : !plansError && <p className="soft">Your plans will be kept here, so you can come back and practice again.</p>}
                </section>
            </main>
        </>
    )
}

export default Home
