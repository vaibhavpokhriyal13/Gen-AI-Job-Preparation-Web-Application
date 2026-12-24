import { useCallback, useEffect, useState } from "react"
import { Link, Outlet, useLocation, useParams } from "react-router"
import Header from "../../../ui/Header"
import Waking from "../../../ui/Waking"
import { errorText } from "../../../ui/text"
import { getPlan } from "../services/interview.api"

/** One interview plan: the header, the tabs, and the data every tab shares. */
const Interview = () => {
    const { interviewId } = useParams()
    const { pathname } = useLocation()
    // Kept with its id, so a slow answer for another plan is never shown here
    const [loaded, setLoaded] = useState({ id: null })

    useEffect(() => {
        let current = true
        getPlan(interviewId)
            .then(({ interviewReport: report, ...rest }) => current && setLoaded({ id: interviewId, plan: { report, ...rest } }))
            .catch((e) => current && setLoaded({ id: interviewId, error: errorText(e, "We couldn’t load this interview plan.") }))
        return () => { current = false }
    }, [interviewId])

    const setPlan = useCallback((change) => setLoaded((l) => ({ ...l, plan: { ...l.plan, ...change(l.plan) } })), [])
    const setReport = useCallback((change) => setPlan((plan) => ({ report: { ...plan.report, ...change } })), [setPlan])

    const base = `/interview/${interviewId}`
    const onPaper = /\/(resume|cover-letter)$/.test(pathname)
    const { plan, error } = loaded.id === interviewId ? loaded : {}
    return (
        <>
            <Header label="Interview plan" links={[[base, "Live interview"], [`${base}/questions`, "Questions"], [`${base}/match`, "Resume match"], [`${base}/pitch`, "Pitch"], [`${base}/road-map`, "Road map"]]}>
                <Link className="btn btn--line btn--small" to={`${base}/resume`} style={{ fontSize: 15, ...(onPaper && { background: "var(--lilac)", color: "var(--lilac-ink)", borderColor: "transparent" }) }}>My resume</Link>
            </Header>
            {error
                ? <main className="center"><h1 className="title title--small">This plan isn’t available</h1><p className="soft" role="alert">{error}</p><Link className="btn btn--main" to="/">Back to my plans</Link></main>
                : plan
                    ? <main key={interviewId}><Outlet context={{ ...plan, id: interviewId, setPlan, setReport }} /></main>
                    : <main className="center"><Waking>Setting up the room…</Waking></main>}
        </>
    )
}

export default Interview
