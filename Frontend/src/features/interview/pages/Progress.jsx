import { useEffect, useState } from "react"
import { Link } from "react-router"
import Header from "../../../ui/Header"
import Waking from "../../../ui/Waking"
import { count, errorText, showDate } from "../../../ui/text"
import { getProgress } from "../services/interview.api"

const Progress = () => {
    const [data, setData] = useState(null)
    const [error, setError] = useState("")

    useEffect(() => {
        getProgress().then(setData).catch((e) => setError(errorText(e, "We couldn’t load your progress.")))
    }, [])

    const empty = data && !data.totalAnswers && !data.interviews.length
    return (
        <>
            <Header />
            <main>
                <section className="wall split" style={{ paddingBottom: 24, rowGap: 16 }}>
                    <div className="words" style={{ flexBasis: 380, paddingBottom: 12 }}><h1 className="title">How practice is going</h1>
                    {data && !empty && <p className="lead">{data.totalAnswers ? `Your answers average ${data.averageScore} out of 10 over ${count(data.totalAnswers, "try", "tries")}.` : "Practice a few single questions to see which skills need work."}{data.due.length ? ` ${count(data.due.length, "question is", "questions are")} worth another try.` : ""}</p>}
                    {empty && <><p className="lead">Answer a question or finish a live interview, and your scores will show up here.</p><Link className="btn btn--main" to="/" style={{ marginTop: 24 }}>Choose a plan</Link></>}</div>
                    {data?.answers.length > 0 && (
                        <figure className="scoreboard">
                            <figcaption className="strong" style={{ marginBottom: 12 }}>Score for each answer, out of 10{data.totalAnswers > data.answers.length ? `, last ${data.answers.length}` : ""}</figcaption>
                            <div className="chart" role="list">
                                {data.answers.map((a, k) => (
                                    <div key={k} role="listitem" tabIndex="0" aria-label={`${showDate(a.at)}: ${a.score} out of 10. ${a.question}`}>
                                        <i style={{ height: `${a.score * 10}%` }} />
                                        <span className="tip" aria-hidden="true"><strong>{a.score} of 10</strong>, {showDate(a.at)}<br />{a.question}</span>
                                    </div>
                                ))}
                            </div>
                            <div className="row small soft" aria-hidden="true" style={{ justifyContent: "space-between", marginTop: 6 }}><span>{showDate(data.answers[0].at)}</span>{data.answers.length > 8 && <span>{showDate(data.answers.at(-1).at)}</span>}</div>
                        </figure>
                    )}
                </section>
                <section className="floor floor--grow">
                    {error ? <p className="error" role="alert">{error}</p> : !data ? <Waking /> : !empty && (
                        <div className="two" style={{ gap: "36px 64px" }}>
                            <div>
                                <h2 className="head">Try these again</h2>
                                {data.due.length
                                    ? <ul className="plans" style={{ gridTemplateColumns: "minmax(0, 1fr)", padding: 0 }}>{data.due.slice(0, 6).map((d) => (
                                        <li key={`${d.report}-${d.kind}-${d.index}`}><Link to={`/interview/${d.report}/questions?type=${d.kind}&question=${d.index + 1}`}><span>{d.question}</span><span className="soft small" style={{ whiteSpace: "nowrap" }}>{d.score} of 10</span></Link></li>))}</ul>
                                    : <p className="soft" style={{ marginTop: 6 }}>Nothing today. Weak answers come back after a day, and strong ones after a week.</p>}
                            </div>
                            {data.skills.length > 0 && <div>
                                <h2 className="head">Skills, weakest first</h2>
                                <ul className="plain" style={{ padding: 0, marginTop: 14, display: "grid", gap: 16 }}>{data.skills.slice(0, 8).map((s) => (
                                    <li key={s.skill}><div className="row" style={{ justifyContent: "space-between", marginBottom: 6 }}><span className="wrap">{s.skill}</span><span className="soft">{s.score} of 10</span></div><div className="meter" aria-hidden="true"><span style={{ width: `${s.score * 10}%` }} /></div></li>))}</ul>
                            </div>}
                            {data.interviews.length > 0 && <div>
                                <h2 className="head">Live interviews</h2>
                                <ul className="plans" style={{ gridTemplateColumns: "minmax(0, 1fr)", padding: 0 }}>{[...data.interviews].reverse().slice(0, 6).map((s) => (
                                    <li key={s.id}><Link to={`/interview/${s.report}?past=${s.id}`}><span><span className="strong">{s.decision}</span><span className="small soft" style={{ display: "block" }}>{showDate(s.at)}</span></span><span className="soft small"><strong style={{ color: "var(--text)" }}>{s.score}</strong> of 100</span></Link></li>))}</ul>
                            </div>}
                        </div>
                    )}
                </section>
            </main>
        </>
    )
}

export default Progress
