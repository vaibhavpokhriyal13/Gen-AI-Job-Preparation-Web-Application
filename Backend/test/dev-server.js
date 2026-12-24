// Runs the real backend with a throwaway database and the fake AI.
// Good for working on the website: nothing here touches your real data or AI quota.
process.env.JWT_SECRET = "local-test-only"
process.env.NODE_ENV = "development"
process.env.CLIENT_URL = process.env.CLIENT_URL || "http://localhost:5173"
process.env.BREVO_API_KEY = ""
process.env.FAKE_AI_DELAY = process.env.FAKE_AI_DELAY || "900"

const { MongoMemoryServer } = require("mongodb-memory-server-core")
const mongoose = require("mongoose")
require("./fake-ai").install()

MongoMemoryServer.create().then(async (server) => {
    await mongoose.connect(server.getUri())
    const port = process.env.PORT || 3000
    require("../src/app").listen(port, () => console.log(`Practice backend is running on port ${port}`))
})
