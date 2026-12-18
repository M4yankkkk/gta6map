import { createBrowserRouter } from "react-router-dom";
import { AtlasPage } from "../pages/AtlasPage";
import { MissionPage } from "../pages/MissionPage";
import { NotFoundPage } from "../pages/NotFoundPage";

export const router = createBrowserRouter([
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

