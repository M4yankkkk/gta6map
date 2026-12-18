import { CrewPage, LeaderboardPage } from "../pages/CompetitionPages";
import { AuthPage } from "../pages/AuthPage";
import { createBrowserRouter } from "react-router-dom";
import { AtlasPage } from "../pages/AtlasPage";
import { MissionPage } from "../pages/MissionPage";
import { NotFoundPage } from "../pages/NotFoundPage";

export const router = createBrowserRouter([
  { path: "/crew", element: <CrewPage /> },
  { path: "/leaderboard", element: <LeaderboardPage /> },
  { path: "/login", element: <AuthPage key="login" /> },
  { path: "/register", element: <AuthPage key="register" register /> },
  {
    path: "/",
    element: <AtlasPage />,
  },
  {
    path: "/missions/:missionId",
    element: <MissionPage />,
  },
  {
    path: "*",
    element: <NotFoundPage />,
  },
]);

