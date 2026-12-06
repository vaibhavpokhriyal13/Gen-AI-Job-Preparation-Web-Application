import { generateInterviewReport, getAllInterviewReports, generateInterviewReportById, generateResumePdf, deleteInterviewReportById } from "../services/interview.api"
import { useContext } from "react"
import { InterviewContext } from "../interview.context"

export const useInterview = () => {
    const context = useContext(InterviewContext)

    if (!context) {
        throw new Error("useInterview must be used within InterviewProvider")
    }

    const { loading, setLoading, report, setReport, reports, setReports } = context


    const generateReport = async ({ jobDescription, selfDescription, resumeFile }) => {
        setLoading(true)
        try {
            const response = await generateInterviewReport({ jobDescription, selfDescription, resumeFile })
            setReport(response.interviewReport)
            return response.interviewReport
        } catch (error) {
            console.error("generateReport error:", error)
            throw error // re-throw so Home.jsx can show the real error message
        } finally {
            setLoading(false)
        }
    }


    // Returns an error message (or null) so the page can show a "not found" state
    // instead of spinning forever.
    const getReportById = async (interviewId) => {
        setLoading(true)
        try {
            const response = await generateInterviewReportById(interviewId)
            setReport(response.interviewReport)
            return null
        } catch (error) {
            console.error(error)
            return error.response?.data?.message || "We couldn't load this interview plan."
        } finally {
            setLoading(false)
        }
    }

    const getAllReports = async () => {
        setLoading(true)
        try {
            const response = await getAllInterviewReports()
            setReports(response.interviewReports)
        } catch (error) {
            console.log(error)
        } finally {
            setLoading(false)
        }
    }

    // Does not touch the shared `loading` flag: the Interview page treats that flag as
    // "report is loading" and would unmount every tab (losing a live interview) mid-download.
    const getResumePdf = async (interviewReportId) => {
        try {
            const response = await generateResumePdf({ interviewReportId })
            const url = window.URL.createObjectURL(new Blob([response], { type: "application/pdf" }))
            const link = document.createElement("a")
            link.href = url
            link.setAttribute("download", `resume_${interviewReportId}.pdf`)
            document.body.appendChild(link) // Firefox needs the link in the DOM
            link.click()
            link.remove()
            setTimeout(() => window.URL.revokeObjectURL(url), 1000)
        } catch (error) {
            console.error("Error downloading PDF:", error)
            throw error // re-throw so callers can manage overlays/error messaging
        }
    }

    const deleteReport = async (interviewId) => {
        setLoading(true)
        try {
            await deleteInterviewReportById(interviewId)
            setReports((prev) => prev.filter(r => (r._id !== interviewId && r.id !== interviewId)))
        } catch (error) {
            console.error("Error deleting report:", error)
            alert("Failed to delete the report. Please try again.")
        } finally {
            setLoading(false)
        }
    }

    return { loading, generateReport, getReportById, getAllReports, report, reports, getResumePdf, deleteReport }
}

