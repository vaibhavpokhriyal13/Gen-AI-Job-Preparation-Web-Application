import { useCallback, useEffect, useRef, useState } from "react"
import { errorText } from "../../../ui/text"

/**
 * Saves a moment after typing stops. Saves run one after another, so an older
 * version can never overwrite a newer one.
 */
export function useAutosave(save) {
    const [status, setStatus] = useState("")
    const pending = useRef(null)
    const timer = useRef(null)
    const queue = useRef(Promise.resolve(true))
    const latestSave = useRef(save)
    useEffect(() => { latestSave.current = save })

    /** Resolves to true when everything is safely stored. */
    const flush = useCallback(() => {
        clearTimeout(timer.current)
        queue.current = queue.current.then(async () => {
            if (!pending.current) return true
            const { value } = pending.current
            pending.current = null
            try {
                await latestSave.current(value)
                if (!pending.current) setStatus("Saved")
                return true
            } catch (error) {
                pending.current ??= { value } // keep it, so the next save tries again
                setStatus(errorText(error, "Not saved yet. We’ll try again when you make a change."))
                return false
            }
        })
        return queue.current
    }, [])

    const change = useCallback((value) => {
        pending.current = { value }
        setStatus("Saving…")
        clearTimeout(timer.current)
        timer.current = setTimeout(flush, 900)
    }, [flush])

    // Leaving the page saves at once
    useEffect(() => () => { flush() }, [flush])

    return { status, change, flush }
}
