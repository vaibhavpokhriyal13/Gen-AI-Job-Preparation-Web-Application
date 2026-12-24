// Checks the Brevo setup by sending one real reset email:
//   npm run test:email -- you@example.com
// The link inside is a sample and won't change any password.
require("dotenv").config()
const { isEmailReady, sendPasswordResetEmail } = require("../src/services/email.service")
const { siteUrl } = require("../src/config/site")

const to = process.argv[2]
const stop = (message) => { console.error(message); process.exitCode = 1 }

if (!to) stop("Add the address to send to: npm run test:email -- you@example.com")
else if (!isEmailReady()) stop("Add BREVO_API_KEY and EMAIL_FROM to Backend/.env first.")
else sendPasswordResetEmail({ to, username: "there", link: `${siteUrl()}/reset-password#sample` })
    .then(() => console.log(`Brevo accepted the email. Check ${to}, and its spam folder.`))
    .catch((error) => stop(`Not sent. ${error.message}`))
