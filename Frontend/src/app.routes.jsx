import { createBrowserRouter, Navigate } from "react-router"
import SignIn from "./features/auth/pages/SignIn"
import ForgotPassword from "./features/auth/pages/ForgotPassword"
import ResetPassword from "./features/auth/pages/ResetPassword"
import Protected from "./features/auth/components/Protected"
import Home from "./features/interview/pages/Home"
import Applications from "./features/interview/pages/Applications"
import Progress from "./features/interview/pages/Progress"
import Interview from "./features/interview/pages/Interview"
import LiveTab from "./features/interview/tabs/LiveTab"
import QuestionsTab from "./features/interview/tabs/QuestionsTab"
import MatchTab from "./features/interview/tabs/MatchTab"
import PitchTab from "./features/interview/tabs/PitchTab"
import RoadMapTab from "./features/interview/tabs/RoadMapTab"
import ResumeTab from "./features/interview/tabs/ResumeTab"
import LetterTab from "./features/interview/tabs/LetterTab"

export const router = createBrowserRouter([
    { path: "/login", element: <SignIn key="in" /> },
    { path: "/register", element: <SignIn key="up" creating /> },
    { path: "/forgot-password", element: <ForgotPassword /> },
    { path: "/reset-password", element: <ResetPassword /> },
    {
        element: <Protected />,
        children: [
            { path: "/", element: <Home /> },
            { path: "/applications", element: <Applications /> },
            { path: "/progress", element: <Progress /> },
            {
                path: "/interview/:interviewId",
                element: <Interview />,
                children: [
                    { index: true, element: <LiveTab /> },
                    { path: "questions", element: <QuestionsTab /> },
                    { path: "match", element: <MatchTab /> },
                    { path: "pitch", element: <PitchTab /> },
                    { path: "road-map", element: <RoadMapTab /> },
                    { path: "resume", element: <ResumeTab /> },
                    { path: "cover-letter", element: <LetterTab /> }
                ]
            }
        ]
    },
    { path: "*", element: <Navigate to="/" replace /> }
])
