export const errorText = (error, fallback) => error?.response?.data?.message || (error?.request && !error.response ? "We can’t reach the server. Check your connection and try again." : fallback)

export const count = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`

export const showDate = (value) => (value ? new Date(value).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" }) : "")

/** Calendar days are saved as midnight UTC, so read them back the same way. */
export const showDay = (value) => (value ? new Date(value).toLocaleDateString(undefined, { day: "numeric", month: "short", timeZone: "UTC" }) : "")
export const dayInput = (value) => (value ? String(value).slice(0, 10) : "")
export const todayInput = () => {
    const now = new Date()
    return new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10)
}
