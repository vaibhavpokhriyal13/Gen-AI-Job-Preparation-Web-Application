import api from "../../../ui/api"

const root = "/api/interview"
const data = (response) => response.data

// Plans
export const createPlan = ({ jobDescription, selfDescription, interviewDate, resumeFile, saveResume, useSavedResume }) => {
    const form = new FormData()
    if (resumeFile) form.append("resume", resumeFile)
    form.append("jobDescription", jobDescription)
    form.append("selfDescription", selfDescription)
    form.append("interviewDate", interviewDate)
    form.append("saveResume", saveResume)
    form.append("useSavedResume", useSavedResume)
    // The browser sets the multipart header itself, with the right boundary
    return api.post(`${root}/`, form).then(data)
}
export const listPlans = () => api.get(root).then(data)
export const getPlan = (id) => api.get(`${root}/report/${id}`).then(data)
export const deletePlan = (id) => api.delete(`${root}/report/${id}`).then(data)
export const updatePlan = (id, change) => api.patch(`${root}/report/${id}`, change).then(data)
export const fitPlanToDate = (id, interviewDate) => api.post(`${root}/report/${id}/plan`, { interviewDate }).then(data)
export const getSavedResume = () => api.get(`${root}/saved-resume`).then(data)
export const deleteSavedResume = () => api.delete(`${root}/saved-resume`).then(data)
export const getProgress = () => api.get(`${root}/progress`).then(data)

// Practice
export const practice = (id, { kind, index, answer }) => api.post(`${root}/practice/${id}`, { kind, index, answer }).then(data)
export const getPitch = (id, regenerate = false) => api.get(`${root}/elevator-pitch/${id}${regenerate ? "?regenerate=true" : ""}`).then(data)
export const startInterview = (id, choices) => api.post(`${root}/live/${id}`, choices).then(data)
export const sendReply = (sessionId, reply) => api.post(`${root}/live/session/${sessionId}/reply`, { reply }).then(data)

// Resume and cover letter
export const writeResume = (id) => api.post(`${root}/resume/${id}`).then(data)
export const saveResume = (id, resumeDraft) => api.put(`${root}/resume/${id}`, { resumeDraft }).then(data)
export const downloadResume = async (id, name) => {
    try {
        const file = await api.get(`${root}/resume/pdf/${id}`, { responseType: "blob" }).then(data)
        const url = URL.createObjectURL(file)
        const link = document.createElement("a")
        link.href = url
        link.download = `${name || "resume"}.pdf`
        document.body.appendChild(link) // Firefox needs the link in the page
        link.click()
        link.remove()
        setTimeout(() => URL.revokeObjectURL(url), 1000)
    } catch (error) {
        // The error message arrives as a file too, so unpack it
        if (error.response?.data instanceof Blob) error.response.data = JSON.parse(await error.response.data.text().catch(() => "{}") || "{}")
        throw error
    }
}
export const writeLetter = (id) => api.post(`${root}/cover-letter/${id}`).then(data)
export const saveLetter = (id, text) => api.put(`${root}/cover-letter/${id}`, { text }).then(data)
