import { useCallback, useEffect, useRef, useState } from "react"

const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition

export const canDictate = Boolean(Recognition)
export const canSpeak = "speechSynthesis" in window

// What is being read aloud now. Only one thing speaks at a time.
let current = null

export const stopSpeaking = () => {
    const stopped = current
    current = null
    window.speechSynthesis?.cancel()
    stopped?.onDone(false)
}

/** Reads text aloud, then calls onDone(true) if it got to the end or onDone(false) if it was stopped. */
function speak(text, onDone) {
    stopSpeaking()
    const words = new SpeechSynthesisUtterance(text)
    words.rate = 0.95
    const voice = window.speechSynthesis.getVoices().find((v) => v.lang.startsWith("en") && /Natural|Google|Samantha|Daniel/.test(v.name))
    if (voice) words.voice = voice
    const mine = { words, onDone }
    const finish = (reachedEnd) => {
        if (current !== mine) return
        current = null
        onDone(reachedEnd)
    }
    // Online voices can begin after they were cancelled, so check again when the sound starts
    words.onstart = () => { if (!current) window.speechSynthesis.cancel() }
    words.onend = () => finish(true)
    words.onerror = () => finish(false)
    current = mine
    window.speechSynthesis.speak(words)
}

// Browsers can keep talking after a page is closed or reloaded
window.addEventListener("pagehide", stopSpeaking)

/** A voice that belongs to one screen: it goes quiet when you leave. */
export function useVoice() {
    const [speaking, setSpeaking] = useState(false)

    const say = useCallback((text, onDone) => {
        if (!canSpeak || !text) return
        speak(text, (reachedEnd) => {
            setSpeaking(false)
            onDone?.(reachedEnd)
        })
        setSpeaking(true)
    }, [])

    useEffect(() => stopSpeaking, [])

    return { speaking, say }
}

const PROBLEMS = {
    "not-allowed": "Allow the microphone in your browser, or type your answer.",
    "service-not-allowed": "Allow the microphone in your browser, or type your answer.",
    "audio-capture": "We can’t find a microphone. You can type your answer.",
    network: "Speech needs an internet connection. You can type your answer.",
    "no-speech": "We didn’t hear anything. Try again, or type your answer."
}

/** Speech to text that adds to whatever is already written. */
export function useDictation(text, setText) {
    const [listening, setListening] = useState(false)
    const [problem, setProblem] = useState("")
    const active = useRef(null)

    const stop = useCallback(() => {
        const recognition = active.current
        active.current = null
        setListening(false)
        if (recognition) {
            recognition.onresult = null
            recognition.stop()
        }
    }, [])

    useEffect(() => () => {
        if (active.current) {
            active.current.onresult = null
            active.current.onend = null
            active.current.abort()
        }
    }, [])

    const toggle = () => {
        if (listening) return stop()
        stopSpeaking()
        setProblem("")
        const before = text.trim() ? `${text.trim()} ` : ""
        const recognition = new Recognition()
        recognition.continuous = true
        recognition.interimResults = true
        recognition.lang = "en-US"
        recognition.onresult = (event) => {
            const heard = Array.from(event.results, (r) => r[0].transcript).join(" ")
            setText((before + heard).replace(/\s+/g, " "))
        }
        recognition.onerror = (event) => { if (event.error !== "aborted") setProblem(PROBLEMS[event.error] || "Speech stopped working. You can type your answer.") }
        recognition.onend = () => { if (active.current === recognition) { active.current = null; setListening(false) } }
        active.current = recognition
        try {
            recognition.start()
            setListening(true)
        } catch {
            active.current = null
            setProblem("Speech stopped working. You can type your answer.")
        }
    }

    return { listening, problem, toggle, stop }
}
