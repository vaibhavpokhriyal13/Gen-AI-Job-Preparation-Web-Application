// Sends mail through Brevo's web API. Render's free plan blocks SMTP ports, so this uses HTTPS.

const isEmailReady = () => Boolean(process.env.BREVO_API_KEY && process.env.EMAIL_FROM)

async function sendPasswordResetEmail({ to, username, link }) {
    if (!isEmailReady()) {
        // Development only: lets you test the reset page without an email account
        console.log(`[Email] Not set up. Password reset link for ${to}: ${link}`)
        return
    }
    const response = await fetch("https://api.brevo.com/v3/smtp/email", {
        method: "POST",
        headers: { "api-key": process.env.BREVO_API_KEY, "content-type": "application/json" },
        body: JSON.stringify({
            sender: { name: "PrepAi", email: process.env.EMAIL_FROM },
            to: [{ email: to }],
            subject: "Reset your PrepAi password",
            textContent: `Hi ${username},\n\nOpen this link to choose a new password. It works once, for 30 minutes:\n${link}\n\nIf you didn't ask for this, you can ignore this email.`
        }),
        signal: AbortSignal.timeout(15000)
    })
    if (!response.ok) {
        const reason = await response.json().catch(() => ({}))
        throw new Error(`Brevo answered ${response.status}: ${reason.message || "no reason given"}`)
    }
}

module.exports = { isEmailReady, sendPasswordResetEmail }
