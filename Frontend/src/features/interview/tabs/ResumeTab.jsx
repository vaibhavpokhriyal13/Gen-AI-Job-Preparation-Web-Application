import { useState } from "react"
import { useOutletContext } from "react-router"
import Waking from "../../../ui/Waking"
import { count, errorText } from "../../../ui/text"
import { downloadResume, saveResume, writeResume } from "../services/interview.api"
import PaperNav from "./PaperNav"
import { useAutosave } from "./useAutosave"

/** One line of the resume, with a question or a warning when it needs the person's eye. */
const Line = ({ label, value, onChange, onRemove }) => (
    <div className={value.check ? "doubt" : undefined}>
        <textarea className="input grows" aria-label={label} rows={Math.max(1, Math.ceil(value.text.length / (window.innerWidth < 720 ? 32 : 85)))} value={value.text} onChange={(e) => onChange({ ...value, text: e.target.value.replace(/\n/g, " "), check: "" })} />
        {value.check
            ? <div className="note row" style={{ marginTop: 6, justifyContent: "space-between" }}><span style={{ flex: "1 1 260px" }}><strong>Is this true?</strong> {value.check}</span><span className="row"><button type="button" className="btn btn--dark btn--small" onClick={() => onChange({ ...value, check: "" })}>Yes, keep it</button><button type="button" className="btn btn--line btn--small" onClick={onRemove}>Remove</button></span></div>
            : <div className="row" style={{ justifyContent: "space-between" }}><span className="small" style={{ color: "var(--purple)", fontWeight: 500 }}>{value.ask && `Add it if you know: ${value.ask}`}</span><button type="button" className="link small" onClick={onRemove}>Remove<span className="hide"> {label}</span></button></div>}
    </div>
)

const Lines = ({ items, onChange, name }) => (
    <div style={{ display: "grid", gap: 6 }}>
        {items.map((b, k) => <Line key={k} label={`${name}, line ${k + 1}`} value={b} onChange={(next) => onChange(items.map((x, i) => (i === k ? next : x)))} onRemove={() => onChange(items.filter((_, i) => i !== k))} />)}
        <button type="button" className="link" style={{ justifySelf: "start" }} onClick={() => onChange([...items, { text: "", source: "", ask: "", check: "" }])}>Add a line</button>
    </div>
)

const Entries = ({ title, items, onChange, labels }) => {
    if (!items.length) return null
    const set = (k, change) => onChange(items.map((x, i) => (i === k ? { ...x, ...change } : x)))
    return (
        <section><h2>{title}</h2>{items.map((e, k) => (
            <div className="entry" key={k}>
                <div className="trio">{Object.entries(labels).map(([key, label]) => <label className="field" key={key}>{label}<input className="input" value={e[key]} onChange={(ev) => set(k, { [key]: ev.target.value })} /></label>)}</div>
                <Lines items={e.bullets} name={e.title || title} onChange={(bullets) => set(k, { bullets })} />
            </div>))}</section>
    )
}

const Editor = ({ id, title, draft: first, onSaved, onRewrite, rewriting, rewriteError }) => {
    const [draft, setDraft] = useState(first)
    const [busy, setBusy] = useState(false)
    const [error, setError] = useState("")
    const autosave = useAutosave((value) => saveResume(id, value).then((d) => onSaved(value, d.openChecks)))

    const set = (change) => {
        const next = { ...draft, ...change }
        setDraft(next)
        setError("")
        autosave.change(next)
    }
    const lines = [draft.summary, ...draft.extras, ...["experience", "projects", "education"].flatMap((k) => draft[k].flatMap((e) => e.bullets))]
    const open = lines.filter((l) => l.check).length

    // Store the last edits first, so they can't land on top of the new version
    const rewrite = async () => {
        await autosave.flush()
        onRewrite()
    }

    const download = async () => {
        if (busy) return
        setBusy(true)
        setError("")
        try {
            if (await autosave.flush()) await downloadResume(id, `${draft.name || "Resume"} - ${title}`)
            else setError("Your latest changes aren’t saved yet. Check your connection and try again.")
        } catch (err) {
            setError(errorText(err, "We couldn’t make the PDF. Please try again."))
        } finally {
            setBusy(false)
        }
    }

    return (
        <>
            <div className="row" style={{ marginBottom: 20, gap: "10px 16px" }}>
                <button type="button" className="btn btn--main" aria-busy={busy} disabled={open > 0 || rewriting} onClick={download}>{busy ? "Making your PDF…" : "Download PDF"}</button>
                <button type="button" className="btn btn--line" aria-busy={rewriting} disabled={rewriting} onClick={rewrite}>{rewriting ? "Writing…" : "Write it again"}</button>
                <span role="status" className="soft">{open ? `${count(open, "line")} to check before you can download` : autosave.status}</span>
            </div>
            {(error || rewriteError) && <p className="error" role="alert" style={{ marginBottom: 16 }}>{error || rewriteError}</p>}
            <fieldset className="sheet paper" disabled={rewriting}>
                {draft.removed.length > 0 && <details className="note"><summary className="strong">We left out {count(draft.removed.length, "detail")} your resume doesn’t mention</summary><ul style={{ paddingLeft: 20, marginTop: 6 }}>{draft.removed.map((r) => <li key={r}>{r}</li>)}</ul></details>}
                <section style={{ display: "grid", gap: 10 }}>
                    <div className="trio"><label className="field">Name<input className="input" value={draft.name} onChange={(e) => set({ name: e.target.value })} /></label><label className="field">Headline<input className="input" value={draft.headline} onChange={(e) => set({ headline: e.target.value })} /></label></div>
                    <label className="field">Contact details, separated by |<input className="input" value={draft.contactText ?? draft.contact.join(" | ")} onChange={(e) => set({ contactText: e.target.value, contact: e.target.value.split("|").map((c) => c.trim()).filter(Boolean) })} /></label>
                </section>
                <section><h2>Summary</h2><Line label="Summary" value={{ ask: "", ...draft.summary }} onChange={(summary) => set({ summary })} onRemove={() => set({ summary: { text: "", check: "" } })} /></section>
                {draft.skills.length > 0 && <section><h2>Skills</h2><div style={{ display: "grid", gap: 10, marginTop: 8 }}>{draft.skills.map((s, k) => (
                    <label className="field" key={k}>{s.label || "Skills"}<input className="input" value={s.itemsText ?? s.items.join(", ")} onChange={(e) => set({ skills: draft.skills.map((x, i) => (i === k ? { ...x, itemsText: e.target.value, items: e.target.value.split(",").map((t) => t.trim()).filter(Boolean) } : x)) })} /></label>))}</div></section>}
                <Entries title="Experience" items={draft.experience} labels={{ title: "Job title", place: "Company", dates: "Dates" }} onChange={(experience) => set({ experience })} />
                <Entries title="Projects" items={draft.projects} labels={{ title: "Project", place: "Link", dates: "Dates" }} onChange={(projects) => set({ projects })} />
                <Entries title="Education" items={draft.education} labels={{ title: "Degree", place: "School", dates: "Dates" }} onChange={(education) => set({ education })} />
                {draft.extras.length > 0 && <section><h2>More</h2><Lines items={draft.extras} name="More" onChange={(extras) => set({ extras })} /></section>}
            </fieldset>
        </>
    )
}

const ResumeTab = () => {
    const { id, report, setPlan, setReport } = useOutletContext()
    const [busy, setBusy] = useState(false)
    const [error, setError] = useState("")
    const [version, setVersion] = useState(0)
    const draft = report.resumeDraft

    const write = async () => {
        if (busy) return
        if (draft && !window.confirm("This replaces the resume below, including your edits. Continue?")) return
        setBusy(true)
        setError("")
        try {
            const { resumeDraft } = await writeResume(id)
            setReport({ resumeDraft })
            setVersion((v) => v + 1)
        } catch (err) {
            setError(errorText(err, "We couldn’t write your resume. Please try again."))
        } finally {
            setBusy(false)
        }
    }

    return (
        <>
            <section className="wall" style={{ paddingBottom: 28 }}>
                <h1 className="title">Your resume for this job</h1>
                <p className="lead">{draft ? "Read every line before you send it. It should sound like you, and all of it should be true." : "We’ll put your most relevant work first and tidy the wording. We only use what you told us, and we’ll ask when a line needs checking."}</p>
            </section>
            <section className="floor floor--grow">
                <PaperNav id={id} />
                {draft
                    ? <Editor key={version} id={id} title={report.title} draft={draft} onRewrite={write} rewriting={busy} rewriteError={error} onSaved={(resumeDraft, resumeChecks) => setPlan((plan) => ({ resumeChecks, report: { ...plan.report, resumeDraft } }))} />
                    : <div style={{ display: "grid", gap: 14, justifyItems: "start" }}>{error && <p className="error" role="alert">{error}</p>}<button type="button" className="btn btn--main btn--big" aria-busy={busy} disabled={busy} onClick={write}>{busy ? "Writing your resume…" : "Write my resume"}</button>{busy && <Waking>This can take half a minute.</Waking>}</div>}
            </section>
        </>
    )
}

export default ResumeTab
