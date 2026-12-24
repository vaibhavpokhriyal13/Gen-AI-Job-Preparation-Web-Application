// The room. Every picture reacts to something real on the page.

const LIGHT = "#e9dcff"
const LILAC = "#d3bfff"
const DARK = "#0a221c"

const CORAL = ["#c24f3b", "#e0664f", "#f08a72", "#b04432"]
const VIOLET = ["#8d7cc0", "#a897da", "#c3b3ef", "#75659f"]

const Chair = ({ colors: [back, arm, seat, base], ...rest }) => (
    <g className="fade" {...rest}>
        <path d="M20 196l-6 22M132 196l6 22" stroke={DARK} strokeWidth="9" strokeLinecap="round" />
        <path d="M4 22C2 6 14 0 26 0s24 8 26 24l14 120v52H22C12 196 8 188 8 178z" fill={back} />
        <rect x="46" y="112" width="104" height="40" rx="13" fill={seat} />
        <rect x="40" y="142" width="108" height="56" rx="12" fill={base} />
        <rect x="30" y="92" width="106" height="36" rx="18" fill={arm} />
        <path d="M34 112h34v86H40c-5 0-8-4-8-9z" fill={arm} />
    </g>
)

export const Tick = ({ size = 18, label }) => (
    <svg width={size} height={size} viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : true}><path d="M3.5 10.5l4.5 4.5 8.5-10" /></svg>
)

export const Mic = () => (
    <svg aria-hidden="true" width="18" height="22" viewBox="0 0 22 26" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round"><rect x="6.5" y="1.5" width="9" height="14" rx="4.5" /><path d="M2 12a9 9 0 0 0 18 0M11 21v4" /></svg>
)

export const Cross = () => (
    <svg aria-hidden="true" width="18" height="18" viewBox="0 0 20 20" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><path d="M4 4l12 12M16 4L4 16" /></svg>
)

/** Two armchairs. The lamp is on over whoever is speaking. */
export const InterviewRoom = ({ them, you }) => {
    const label = them && you ? "Two armchairs with both lamps on." : you ? "Two armchairs. The light is on you." : "Two armchairs. The light is on the interviewer."
    const light = (on) => ({ opacity: on ? 0.17 : 0.03 })
    return (
        <svg className="room" role="img" aria-label={label} viewBox="0 -46 460 408" preserveAspectRatio="xMaxYMax meet" style={{ marginBottom: -30 }}>
            <rect x="180" y="52" width="100" height="128" rx="4" fill={DARK} /><rect x="188" y="60" width="84" height="112" fill="#33265c" /><circle cx="248" cy="88" r="13" fill="#f3e9ff" />
            <path d="M188 146c18-16 30-14 44-4s24 8 40-4v34h-84z" fill="#1d1638" /><path d="M230 60v112M188 112h84" stroke={DARK} strokeWidth="5" /><rect x="172" y="176" width="116" height="9" rx="3" fill="#1f4d40" />
            <path d="M230 268v62M206 330h48" stroke={DARK} strokeWidth="7" strokeLinecap="round" /><rect x="192" y="258" width="76" height="10" rx="5" fill="#2b6353" /><path d="M204 238h13l-2 20h-9zM243 238h13l-2 20h-9z" fill="#cfe6dc" opacity=".55" />
            <ellipse className="fade" cx="108" cy="334" rx="112" ry="13" fill={LIGHT} style={light(them)} /><ellipse className="fade" cx="352" cy="334" rx="112" ry="13" fill={LIGHT} style={light(you)} />
            <path className="fade" d="M84 62L8 330h200L132 62z" fill={LIGHT} style={light(them)} /><path className="fade" d="M328 62l-76 268h200L376 62z" fill={LIGHT} style={light(you)} />
            <path d="M40-43h380" stroke={DARK} strokeWidth="6" strokeLinecap="round" /><path d="M108-43v77M352-43v77" stroke={DARK} strokeWidth="5" />
            <path d="M92 32h32l22 32H70zM336 32h32l22 32h-76z" fill="#5f5485" />
            <path className="fade" d="M92 32h32l22 32H70z" fill={LILAC} style={{ opacity: them ? 1 : 0 }} /><path className="fade" d="M336 32h32l22 32h-76z" fill={LILAC} style={{ opacity: you ? 1 : 0 }} />
            <Chair colors={VIOLET} transform="translate(22 112)" style={{ opacity: them ? 1 : 0.62 }} /><Chair colors={CORAL} transform="translate(438 112) scale(-1 1)" style={{ opacity: you ? 1 : 0.62 }} />
            <g className="names" fill="#cfdcd2" fontSize="14" textAnchor="middle" aria-hidden="true"><text x="108" y="360">Interviewer</text><text x="352" y="360">You</text></g>
        </svg>
    )
}

/** The lobby. The lamp turns on with the job description, and the door opens when the plan is ready. */
export const Lobby = ({ lamp, open }) => (
    <svg className="room" role="img" aria-label={`A waiting room. The lamp is ${lamp ? "on" : "off"} and the door is ${open ? "open" : "closed"}.`} viewBox="0 0 600 372" preserveAspectRatio="xMinYMax meet">
        <rect x="410" y="62" width="160" height="310" fill={DARK} /><rect x="422" y="74" width="136" height="298" fill="#1f4d40" /><path d="M440 94h100v112H440zM440 226h100v122H440z" fill="#1a4237" /><circle cx="436" cy="216" r="6" fill={LILAC} />
        <g className="fade" style={{ opacity: open ? 1 : 0 }}><rect x="422" y="74" width="136" height="298" fill={LIGHT} /><path d="M558 74l-62 22v276h62z" fill="#1f4d40" /><path d="M548 96l-42 14v98l42-6zM548 222l-42 6v124h42z" fill="#1a4237" /><circle cx="504" cy="222" r="5" fill={LILAC} /></g>
        <path className="fade" d="M78 88L8 372h282L162 88z" fill={LIGHT} style={{ opacity: lamp ? 0.16 : 0 }} />
        <path d="M120 84v288" stroke={DARK} strokeWidth="7" /><path d="M84 20h72l32 70H52z" fill="#8f7db8" /><path className="fade" d="M84 20h72l32 70H52z" fill={LILAC} style={{ opacity: lamp ? 1 : 0 }} /><path d="M120 20h36l32 70h-68z" fill="#1b1033" opacity=".14" /><path d="M84 372a36 10 0 0 1 72 0z" fill={DARK} />
        <path d="M208 352l-8 20M352 352l8 20" stroke={DARK} strokeWidth="10" strokeLinecap="round" />
        <path d="M202 306V182c0-36 27-54 78-54s78 18 78 54v124z" fill="#e0664f" /><path d="M280 128c51 0 78 18 78 54v124h-60c14-60 10-130-18-178z" fill="#c24f3b" /><rect x="196" y="272" width="168" height="50" rx="14" fill="#f08a72" /><rect x="194" y="312" width="172" height="46" rx="12" fill="#b04432" /><rect x="170" y="240" width="46" height="118" rx="21" fill="#e0664f" /><rect x="344" y="240" width="46" height="118" rx="21" fill="#a83f2e" />
        <ellipse className="fade" cx="149" cy="377" rx="146" ry="14" fill={LIGHT} style={{ opacity: lamp ? 0.16 : 0 }} /><path className="fade" d="M422 372h136l34 26H400z" fill={LIGHT} style={{ opacity: open ? 0.3 : 0 }} />
    </svg>
)

/** The dressing room door on the sign-in pages. */
export const Door = ({ open, plate }) => (
    <svg className="room" role="img" aria-label={`A dressing room door with a star. It is ${open ? "open" : "closed"}.`} viewBox="0 0 420 380" preserveAspectRatio="xMinYMax meet">
        <rect x="-2000" y="380" width="5000" height="1600" fill="#0b231c" />
        <path d="M196 22h28l16 26h-60z" fill={LILAC} /><path d="M186 48L70 380h280L234 48z" fill={LIGHT} opacity=".13" /><rect x="118" y="72" width="184" height="308" fill={DARK} /><rect x="130" y="84" width="160" height="296" fill="#1f4d40" /><rect x="148" y="212" width="124" height="146" fill="#1a4237" />
        <path d="M210 104l9.4 19.6 21.6 2.9-15.8 14.9 3.9 21.4-19.1-10.4-19.1 10.4 3.9-21.4-15.8-14.9 21.6-2.9z" fill={LILAC} /><circle cx="277" cy="232" r="6.5" fill={LILAC} />
        <rect x="314" y="170" width="106" height="30" rx="4" fill="#f3f6ee" /><text x="367" y="190" textAnchor="middle" fontSize="14" fontWeight="600" fill="#113129">{plate.length > 12 ? `${plate.slice(0, 11)}…` : plate}</text>
        <g className="fade" style={{ opacity: open ? 1 : 0 }}><rect x="130" y="84" width="160" height="296" fill={LIGHT} /><path d="M130 84l64 22v274h-64z" fill="#1f4d40" /><path d="M130 380h160l40 30H90z" fill={LIGHT} opacity=".35" /><circle cx="184" cy="236" r="5" fill={LILAC} /></g>
        <path d="M352 380l-9-54h54l-9 54z" fill="#e0664f" /><path d="M370 328c-6-36-30-44-38-46 0 26 14 42 38 46zM370 328c-2-44 10-66 20-76 10 30 4 58-20 76zM371 328c14-28 32-32 44-32-6 22-22 32-44 32z" fill="#3f8a6d" />
    </svg>
)

/** One card per question. Cards light up when they have been practiced. */
export const CardBoard = ({ rows, current }) => {
    const size = Math.min(38, 250 / Math.max(...rows.map((r) => r.length), 1) - 12)
    const done = rows.flat().filter((c) => c.done).length
    return (
        <svg className="room" role="img" aria-label={`The interviewer’s armchair beside ${rows.flat().length} question cards. ${done} practiced.`} viewBox="0 0 520 220" preserveAspectRatio="xMaxYMax meet">
            <rect x="6" y="44" width="272" height="124" rx="6" fill={DARK} /><rect x="13" y="51" width="258" height="110" rx="2" fill="#1d4a3d" />
            {rows.map((row, r) => row.map((card, k) => {
                const x = 24 + k * (size + 11), y = 62 + r * 50
                return (
                    <g key={card.id} transform={`translate(${x} ${y}) scale(${size / 38})`} fill="none" strokeLinecap="round" strokeLinejoin="round">
                        <rect width="38" height="38" rx="4" fill={card.done ? LILAC : "#113129"} stroke={card.id === current ? "#f3f6ee" : card.done ? LILAC : "#7d998e"} strokeWidth="2.5" />
                        <path d={card.done ? "M10 20l7 7 12-15" : "M10 15h18M10 24h11"} stroke={card.done ? "#1b1033" : "#7d998e"} strokeWidth="3.5" />
                    </g>
                )
            }))}
            <path d="M416-8v34" stroke={DARK} strokeWidth="5" /><path d="M401 24h30l20 30h-70z" fill={LILAC} /><path d="M394 54l-62 166h168L438 54z" fill={LIGHT} opacity=".17" /><ellipse cx="416" cy="223" rx="96" ry="9" fill={LIGHT} opacity=".17" />
            <Chair colors={VIOLET} transform="translate(361 60) scale(.72)" />
        </svg>
    )
}

/** Your resume on the wall. Missing skills are dashed until you add them. */
export const ResumeOnWall = ({ slots }) => {
    const shown = slots.slice(0, 4)
    const step = shown.length > 3 ? 31 : 40
    return (
        <svg className="room" role="img" aria-label={`Your resume on the wall with ${slots.filter((s) => s.added).length} of ${slots.length} missing skills added.`} viewBox="0 0 440 300" preserveAspectRatio="xMaxYMax meet">
            <path d="M220 0v26" stroke={DARK} strokeWidth="5" /><path d="M202 24h36l26 34h-88z" fill={LILAC} /><path d="M184 58L70 300h300L256 58z" fill={LIGHT} opacity=".17" />
            <rect x="118" y="82" width="204" height="218" fill={DARK} /><rect x="126" y="90" width="188" height="210" fill="#f3f6ee" /><rect x="144" y="108" width="84" height="12" rx="3" fill="#113129" /><path d="M144 134h150M144 150h128" stroke="#b9c8bd" strokeWidth="6" strokeLinecap="round" />
            {shown.map((s, k) => (
                <g key={s.skill}>
                    <rect x="144" y={170 + k * step} width="152" height={step - 8} rx="5" fill={s.added ? "#e4dafa" : "none"} stroke="#5b3fa8" strokeWidth="2" strokeDasharray={s.added ? undefined : "5 5"} />
                    <text x="154" y={170 + k * step + (step - 8) / 2 + 5} fontSize="16.5" fontWeight="600" fill="#3f2a7d">{s.skill.length > 15 ? `${s.skill.slice(0, 14)}…` : s.skill}</text>
                </g>
            ))}
        </svg>
    )
}

export const PitchChair = ({ lit }) => (
    <svg className="room wide" role="img" aria-label={lit ? "Your armchair under a lit lamp." : "Your armchair. The lamp is off because time is up."} viewBox="0 0 240 350" preserveAspectRatio="xMaxYMax meet" style={{ flex: "1 1 200px", maxWidth: 300 }}>
        <path d="M120 0v54" stroke={DARK} strokeWidth="5" /><path d="M104 52h32l24 32H80z" fill="#5f5485" /><path className="fade" d="M104 52h32l24 32H80z" fill={LILAC} style={{ opacity: lit ? 1 : 0 }} />
        <path className="fade" d="M94 84L6 350h228L146 84z" fill={LIGHT} style={{ opacity: lit ? 0.17 : 0.03 }} /><ellipse className="fade" cx="120" cy="354" rx="124" ry="13" fill={LIGHT} style={{ opacity: lit ? 0.17 : 0.03 }} />
        <Chair colors={CORAL} transform="translate(200 132) scale(-1 1)" style={{ opacity: lit ? 1 : 0.62 }} />
    </svg>
)

export const DayLamp = ({ lit }) => (
    <svg aria-hidden="true" viewBox="0 0 160 210">
        <path d="M80 0v50" stroke={DARK} strokeWidth="5" /><path className="fade" d="M54 82L4 210h152L106 82z" fill={LIGHT} style={{ opacity: lit ? 0.2 : 0 }} />
        <path d="M64 48h32l24 34H40z" fill="#5f5485" /><path className="fade" d="M64 48h32l24 34H40z" fill={LILAC} style={{ opacity: lit ? 1 : 0 }} />
    </svg>
)
