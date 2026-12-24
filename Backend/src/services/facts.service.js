// Plain-code fact checks for AI-written text. Nothing here calls a model.

const NUMBER_WORDS = {
    two: "2", three: "3", four: "4", five: "5", six: "6", seven: "7", eight: "8", nine: "9", ten: "10",
    eleven: "11", twelve: "12", twenty: "20", thirty: "30", forty: "40", fifty: "50", hundred: "100"
}

const normalize = (text) => String(text || "")
    .toLowerCase()
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u2010-\u2015]/g, "-")
    .replace(/\s+/g, " ")
    .trim()

/** Every number in a text as a comparable string: "1,200" → "1200", "4.10" → "4.1", "five" → "5". */
function numbersIn(text) {
    const clean = normalize(text).replace(/(\d),(?=\d{3}\b)/g, "$1")
    // Digits that belong to a name (ES6, H2, S3, Web3) are not measurements
    const digits = (clean.match(/(?<![a-z\d.])\d+(?:\.\d+)?/g) || []).map((n) => String(parseFloat(n)))
    const words = (clean.match(/[a-z]+/g) || []).filter((w) => NUMBER_WORDS[w]).map((w) => NUMBER_WORDS[w])
    return [...new Set([...digits, ...words])]
}

/** Numbers that appear in `text` but nowhere in `source`. */
function unsupportedNumbers(text, source) {
    const known = new Set(numbersIn(source))
    return numbersIn(text).filter((n) => !known.has(n))
}

const escapeRegExp = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")

// "x.js" is often written "x". Not for Next or Express, which are also everyday words.
const BASE_NAMES = new Set(["react", "vue", "angular", "node", "redux", "three", "d3", "backbone", "ember", "nuxt"])
// Names that are also everyday words or single letters only count with the same capital letters.
const CASE_SENSITIVE = new Set(["go", "r", "c", "rust", "swift", "dart", "scala", "spring", "express", "excel", "word", "access", "teams", "bash", "chef", "puppet", "spark"])

function spellings(term) {
    const t = String(term || "").trim()
    const out = new Set([t])
    const js = t.match(/^(.+?)[.\s]?js$/i)
    if (js) {
        const base = js[1].trim()
        out.add(`${base}.js`).add(`${base}js`).add(`${base} js`)
        if (BASE_NAMES.has(base.toLowerCase())) out.add(base)
    } else if (BASE_NAMES.has(t.toLowerCase())) {
        out.add(`${t}.js`).add(`${t}js`)
    }
    if (/([a-z]{4,}|[A-Z]{2,})s$/.test(t)) out.add(t.slice(0, -1))
    else if (/[a-z]{3,}$/i.test(t)) out.add(`${t}s`)
    if (t.includes("-")) out.add(t.replace(/-/g, " "))
    if (/\w \w/.test(t)) out.add(t.replace(/ /g, "-"))
    return [...out].filter(Boolean)
}

/** Whole-word search, so "Java" is not found inside "JavaScript" and "C" is not found in "C++". */
function mentions(text, term, aliases = []) {
    const source = String(text || "").replace(/\s+/g, " ")
    return [term, ...aliases].filter(Boolean).some((name) => {
        const flags = CASE_SENSITIVE.has(String(name).toLowerCase()) || String(name).trim().length === 1 ? "" : "i"
        return spellings(name).some((s) =>
            new RegExp(`(?<![A-Za-z0-9])${escapeRegExp(s)}(?![A-Za-z0-9+#])`, flags).test(source)
        )
    })
}

/** True when `phrase` is written in the source, ignoring capitals, spacing and punctuation. */
function isWritten(phrase, source) {
    const strip = (s) => normalize(s).replace(/[^\p{L}\p{N}]+/gu, " ").trim()
    const p = strip(phrase)
    return !p || ` ${strip(source)} `.includes(` ${p} `)
}

module.exports = { numbersIn, unsupportedNumbers, mentions, isWritten }
