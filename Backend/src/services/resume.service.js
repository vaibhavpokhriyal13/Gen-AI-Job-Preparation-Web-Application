const { unsupportedNumbers, mentions, isWritten } = require("./facts.service")

const text = (value, max = 400) => (typeof value === "string" ? value.replace(/\s+/g, " ").trim().slice(0, max) : "")
const list = (value, max) => (Array.isArray(value) ? value.slice(0, max) : [])

/** Force any input (AI output or a saved edit) into the one shape the page and the PDF know. */
function shapeDraft(raw) {
    const d = raw && typeof raw === "object" ? raw : {}
    const bullets = (value) => list(value, 12).map((b) => ({
        text: text(b?.text ?? b, 600),
        source: text(b?.source, 600),
        ask: text(b?.ask, 200),
        check: text(b?.check, 300)
    })).filter((b) => b.text)
    const entries = (value) => list(value, 12).map((e) => ({
        title: text(e?.title, 160),
        place: text(e?.place, 160),
        dates: text(e?.dates, 80),
        bullets: bullets(e?.bullets)
    })).filter((e) => e.title || e.place || e.bullets.length)
    return {
        name: text(d.name, 100),
        headline: text(d.headline, 120),
        contact: list(d.contact, 8).map((c) => text(c, 160)).filter(Boolean),
        summary: { text: text(d.summary?.text ?? d.summary, 900), check: text(d.summary?.check, 300) },
        experience: entries(d.experience),
        projects: entries(d.projects),
        education: entries(d.education),
        skills: list(d.skills, 10).map((s) => ({ label: text(s?.label, 60), items: list(s?.items, 30).map((i) => text(i, 60)).filter(Boolean) })).filter((s) => s.items.length),
        extras: bullets(d.extras),
        removed: list(d.removed, 30).map((r) => text(r, 200)).filter(Boolean)
    }
}

/**
 * Compare an AI-written draft with what the person actually wrote.
 * Facts that can't be found are removed or put back; anything uncertain is
 * marked with `check`, and the PDF stays locked until the person settles it.
 */
function checkDraft(raw, { resume, selfDescription, requirements = [] }) {
    const source = `${resume || ""}\n${selfDescription || ""}`
    const draft = shapeDraft(raw)
    draft.removed = []

    const problem = (value) => {
        const numbers = unsupportedNumbers(value, source)
        if (numbers.length) return `Your resume doesn’t mention ${numbers.join(" or ")}.`
        const skill = requirements.find((r) => mentions(value, r.skill, r.aliases) && !mentions(source, r.skill, r.aliases))
        return skill ? `Your resume doesn’t mention ${skill.skill}.` : ""
    }

    const checkBullet = (b) => {
        const issue = problem(b.text)
        // The person's own words are always safe to fall back to
        if (issue && b.source && isWritten(b.source, source)) return { ...b, text: b.source, check: "" }
        return { ...b, check: issue }
    }

    const dropUnwritten = (value, what) => {
        if (!value || isWritten(value, source)) return value
        draft.removed.push(`${what}: ${value}`)
        return ""
    }

    draft.name = dropUnwritten(draft.name, "Name")
    draft.contact = draft.contact.filter((c) => dropUnwritten(c, "Contact"))
    draft.summary.check = problem(draft.summary.text)
    for (const key of ["experience", "projects", "education"]) {
        draft[key] = draft[key]
            .map((e) => ({
                title: dropUnwritten(e.title, "Title"),
                place: dropUnwritten(e.place, "Place"),
                dates: dropUnwritten(e.dates, "Dates"),
                bullets: e.bullets.map(checkBullet)
            }))
            .filter((e) => e.title || e.place)
    }
    draft.extras = draft.extras.map(checkBullet)
    draft.skills = draft.skills
        .map((s) => ({ ...s, items: s.items.filter((i) => mentions(source, i) || dropUnwritten(i, "Skill")) }))
        .filter((s) => s.items.length)
    return draft
}

/** How many lines still need the person's decision. */
function openChecks(draft) {
    const d = shapeDraft(draft)
    const bullets = [...d.experience, ...d.projects, ...d.education].flatMap((e) => e.bullets).concat(d.extras)
    return bullets.filter((b) => b.check).length + (d.summary.check ? 1 : 0)
}

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]))

/** One plain single-column layout that applicant tracking systems can read. */
function renderResumeHtml(raw) {
    const d = shapeDraft(raw)
    const section = (title, body) => (body ? `<section><h2>${title}</h2>${body}</section>` : "")
    const bullets = (items) => (items.length ? `<ul>${items.map((b) => `<li>${esc(b.text)}</li>`).join("")}</ul>` : "")
    const entries = (items) => items.map((e) => `<div class="entry"><p class="line"><span><strong>${esc(e.title)}</strong>${e.title && e.place ? ", " : ""}${esc(e.place)}</span><span class="dates">${esc(e.dates)}</span></p>${bullets(e.bullets)}</div>`).join("")
    return `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>${esc(d.name || "Resume")}</title><style>
*{box-sizing:border-box}body{margin:0;font:10.5pt/1.45 Arial,Helvetica,sans-serif;color:#1a1a1a}
h1{margin:0;font-size:22pt;line-height:1.15}.headline{margin:2pt 0 0;font-size:12pt;font-weight:bold;color:#1f4d40}
.contact{margin:4pt 0 0;color:#444}h2{margin:13pt 0 5pt;padding-bottom:2pt;border-bottom:1pt solid #1f4d40;font-size:11.5pt;color:#1f4d40;break-after:avoid}
p{margin:0}.entry{margin-bottom:7pt;break-inside:avoid}.line{display:flex;justify-content:space-between;gap:12pt}.dates{white-space:nowrap;color:#444}
ul{margin:2pt 0 0;padding-left:14pt}li{margin-bottom:2pt}</style></head><body>
<h1>${esc(d.name)}</h1>${d.headline ? `<p class="headline">${esc(d.headline)}</p>` : ""}${d.contact.length ? `<p class="contact">${d.contact.map(esc).join(" | ")}</p>` : ""}
${section("Summary", d.summary.text && `<p>${esc(d.summary.text)}</p>`)}
${section("Skills", d.skills.map((s) => `<p>${s.label ? `<strong>${esc(s.label)}:</strong> ` : ""}${s.items.map(esc).join(", ")}</p>`).join(""))}
${section("Experience", entries(d.experience))}
${section("Projects", entries(d.projects))}
${section("Education", entries(d.education))}
${section("More", bullets(d.extras))}
</body></html>`
}

module.exports = { shapeDraft, checkDraft, openChecks, renderResumeHtml }
