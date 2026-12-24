const fs = require("fs")
const puppeteer = require("puppeteer")

// Edge comes with Windows, and Puppeteer can't look it up by name
const EDGE = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe"

async function openBrowser() {
    const options = { headless: true, args: ["--no-sandbox", "--disable-setuid-sandbox", "--disable-dev-shm-usage"] }
    if (process.env.PUPPETEER_EXECUTABLE_PATH) {
        return puppeteer.launch({ ...options, executablePath: process.env.PUPPETEER_EXECUTABLE_PATH })
    }
    // Puppeteer's own Chrome first, then a Chrome or Edge that is already installed on this computer
    const choices = [{}, { channel: "chrome" }]
    if (fs.existsSync(EDGE)) choices.push({ executablePath: EDGE })
    let firstError
    for (const choice of choices) {
        try {
            return await puppeteer.launch({ ...options, ...choice })
        } catch (error) {
            firstError ??= error
        }
    }
    throw firstError
}

async function htmlToPdf(html) {
    const browser = await openBrowser()
    try {
        const page = await browser.newPage()
        // The page holds text written by users: no scripts and no network requests
        await page.setJavaScriptEnabled(false)
        await page.setRequestInterception(true)
        page.on("request", (request) => {
            if (request.url().startsWith("data:") || request.url() === "about:blank") request.continue()
            else request.abort()
        })
        await page.setContent(html, { waitUntil: "domcontentloaded", timeout: 60000 })
        const pdf = await page.pdf({ format: "A4", printBackground: true, margin: { top: "15mm", right: "16mm", bottom: "15mm", left: "16mm" } })
        return Buffer.from(pdf)
    } finally {
        await browser.close()
    }
}

module.exports = { htmlToPdf }
