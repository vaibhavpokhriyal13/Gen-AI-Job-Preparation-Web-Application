import { useState } from "react"
import { useOutletContext } from "react-router"
import Waking from "../../../ui/Waking"
import { errorText } from "../../../ui/text"
import { saveLetter, writeLetter } from "../services/interview.api"
import PaperNav from "./PaperNav"
import { useAutosave } from "./useAutosave"

const LetterTab = () => {
    const { id, report, setReport } = useOutletContext()
    const letter = report.coverLetter || {}
    const [text, setText] = useState(letter.text || "")
    const [started, setStarted] = useState(Boolean(letter.text))
    const [busy, setBusy] = useState(false)
    const [error, setError] = useState("")
    const [copied, setCopied] = useState("")
    const autosave = useAutosave((value) => saveLetter(id, value).then((d) => setReport({ coverLetter: d.coverLetter })))

    const write = async () => {
        if (busy) return
        if (text.trim() && !window.confirm("This replaces the letter below, including your edits. Continue?")) return
        setBusy(true)
        setError("")
        try {
            await autosave.flush()
            const { coverLetter } = await writeLetter(id)
            setReport({ coverLetter })
            setText(coverLetter.text)
            setStarted(true)
        } catch (err) {
            setError(errorText(err, "We couldn’t write your cover letter. Please try again."))
        } finally {
            setBusy(false)
        }
    }

    const copy = async () => {
        try {
            await navigator.clipboard.writeText(text)
            setCopied("Copied")
        } catch {
            setCopied("Couldn’t copy. Select the text instead.")
        }
    }

    return (
        <>
            <section className="wall wall--papers">
                <div><h1 className="title">Your cover letter</h1>
                <p className="lead lead--wide">{started ? "Make it sound like you. Your changes are saved as you type." : "A short letter for this job, written only from what you told us."}</p></div>
                <PaperNav id={id} />
            </section>
            <section className="floor floor--grow">
                {error && <p className="error" role="alert" style={{ marginBottom: 14 }}>{error}</p>}
                {started
                    ? <div className="bench">
                        <div className="tools">
                            <button type="button" className="btn btn--main" onClick={copy}>Copy letter</button>
                            <button type="button" className="btn btn--line" aria-busy={busy} disabled={busy} onClick={write}>{busy ? "Writing…" : "Write it again"}</button>
                            <span role="status" className="soft">{copied || autosave.status}</span>
                        </div>
                        <div className="sheet">
                            {letter.check && <p className="note" style={{ marginBottom: 14 }}>{letter.check}</p>}
                            <label className="hide" htmlFor="letter">Cover letter</label>
                            <textarea className="input" id="letter" rows="18" maxLength="6000" readOnly={busy} value={text} onChange={(e) => { setText(e.target.value); setCopied(""); autosave.change(e.target.value) }} style={{ margin: 0, fontSize: 17, lineHeight: 1.65 }} />
                        </div>
                    </div>
                    : <div style={{ display: "grid", gap: 14, justifyItems: "start" }}><button type="button" className="btn btn--main btn--big" aria-busy={busy} disabled={busy} onClick={write}>{busy ? "Writing your letter…" : "Write my cover letter"}</button>{busy && <Waking>This takes a few seconds.</Waking>}</div>}
            </section>
        </>
    )
}

export default LetterTab
