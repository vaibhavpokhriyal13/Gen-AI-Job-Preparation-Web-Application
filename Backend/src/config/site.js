// Which website this backend belongs to. Change LIVE_SITE if the website ever moves.
const LIVE_SITE = "https://gen-ai-job-preparation-web-applicat-eta.vercel.app"
const LOCAL_SITE = "http://localhost:5173"

const clean = (url) => (url || "").trim().replace(/\/+$/, "")
const isLocal = (url) => /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(url)
const isProduction = () => process.env.NODE_ENV === "production" || Boolean(process.env.RENDER)

/** The address used in emailed links. A local CLIENT_URL is ignored on the live server. */
function siteUrl() {
    const chosen = clean(process.env.CLIENT_URL)
    if (isProduction()) return chosen && !isLocal(chosen) ? chosen : LIVE_SITE
    return chosen || LOCAL_SITE
}

/** Only our own website may call this backend from a browser. */
function isOurSite(origin) {
    if ([LIVE_SITE, LOCAL_SITE, siteUrl()].includes(origin)) return true
    return !isProduction() && isLocal(origin) // any local port while developing
}

module.exports = { LIVE_SITE, isProduction, siteUrl, isOurSite }
