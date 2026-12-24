const { mentions } = require("./facts.service")

// The match score is arithmetic, not an AI opinion: the same resume and the same
// requirements always give the same number, and every point can be explained.
const WEIGHTS = { must: 55, nice: 20, title: 15, sections: 10 }

const SECTIONS = [
    ["Contact details", /[\w.+-]+@[\w-]+\.\w+|\+?\d[\d\s().-]{8,}\d/],
    ["Experience or projects", /\b(experience|employment|work history|projects?|internships?)\b/i],
    ["Education", /\b(education|university|college|bachelor|master|degree|b\.?tech|diploma|school)\b/i],
    ["Skills", /\b(skills?|technologies|tech stack|tools)\b/i]
]

const FILLER = new Set(["senior", "junior", "lead", "staff", "principal", "mid", "level", "the", "and", "of", "for", "a", "an", "i", "ii", "iii", "intern", "sr", "jr", "at", "in"])

function titleWords(title) {
    return [...new Set(String(title || "").toLowerCase().split(/[^\p{L}\p{N}+#]+/u).filter((w) => w.length > 1 && !FILLER.has(w)))]
}

/**
 * Keep only requirements that really are in the job description, once each.
 */
function cleanRequirements(requirements, jobDescription) {
    const seen = new Set()
    return (Array.isArray(requirements) ? requirements : [])
        .filter((r) => r && typeof r.skill === "string" && r.skill.trim())
        .map((r) => ({
            skill: r.skill.trim().slice(0, 60),
            aliases: (Array.isArray(r.aliases) ? r.aliases : []).filter((a) => typeof a === "string" && a.trim()).map((a) => a.trim().slice(0, 60)).slice(0, 6),
            importance: r.importance === "nice" ? "nice" : "must"
        }))
        .filter((r) => {
            const key = r.skill.toLowerCase()
            if (seen.has(key) || !mentions(jobDescription, r.skill, r.aliases)) return false
            seen.add(key)
            return true
        })
        .slice(0, 25)
}

function scoreMatch({ requirements, title, resume, selfDescription }) {
    const profile = `${resume || ""}\n${selfDescription || ""}`
    const checked = requirements.map((r) => ({ ...r, found: mentions(profile, r.skill, r.aliases) }))
    const parts = []

    const addPart = (key, label, found, total, detail) => {
        if (!total) return
        parts.push({ key, label, found, total, max: WEIGHTS[key], points: Math.round((WEIGHTS[key] * found) / total), detail })
    }

    const must = checked.filter((r) => r.importance === "must")
    const nice = checked.filter((r) => r.importance === "nice")
    const mustFound = must.filter((r) => r.found).length
    const niceFound = nice.filter((r) => r.found).length
    addPart("must", "Skills they require", mustFound, must.length, `${mustFound} of ${must.length} found`)
    addPart("nice", "Skills that help", niceFound, nice.length, `${niceFound} of ${nice.length} found`)

    const words = titleWords(title)
    const wordsFound = words.filter((w) => mentions(profile, w)).length
    addPart("title", "Job title", wordsFound, words.length, `${wordsFound} of ${words.length} title words found`)

    // Sections only make sense for a resume, not for a few typed lines
    if (String(resume || "").trim()) {
        const missing = SECTIONS.filter(([, test]) => !test.test(resume)).map(([name]) => name)
        addPart("sections", "Resume sections", SECTIONS.length - missing.length, SECTIONS.length,
            missing.length ? `Not found: ${missing.join(", ").toLowerCase()}` : "All found")
    }

    // Parts with nothing to measure are left out, and the rest is scaled to 100
    const max = parts.reduce((sum, p) => sum + p.max, 0)
    const got = parts.reduce((sum, p) => sum + (p.max * p.found) / p.total, 0)
    return {
        matchScore: max ? Math.round((100 * got) / max) : 0,
        scoreParts: parts,
        matchedSkills: checked.filter((r) => r.found).map((r) => r.skill),
        missing: checked.filter((r) => !r.found).sort((a, b) => (a.importance === b.importance ? 0 : a.importance === "must" ? -1 : 1))
    }
}

/** Join the missing requirements with the AI's advice for each one. */
function buildSkillGaps(missing, aiGaps) {
    const advice = new Map((Array.isArray(aiGaps) ? aiGaps : []).filter((g) => g?.skill).map((g) => [g.skill.trim().toLowerCase(), g]))
    return missing.slice(0, 8).map((r) => {
        const ai = advice.get(r.skill.toLowerCase())
        return {
            skill: r.skill,
            severity: r.importance === "must" ? "high" : "medium",
            // A line without blanks would be a made-up claim
            bulletFix: /\[.+?\]/.test(ai?.bulletFix || "") ? ai.bulletFix : `Worked on ${r.skill} for [which project], so that [what changed].`,
            advice: ai?.advice || `Learn the basics of ${r.skill} and be ready to say how you would get up to speed.`
        }
    })
}

module.exports = { cleanRequirements, scoreMatch, buildSkillGaps }
