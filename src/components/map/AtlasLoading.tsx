import { Navigation } from "lucide-react";
import "./atlas-loading.css";

export type LoadStage = "campaign" | "atlas" | "tiles" | "ready";

const messages = {
  campaign: "Loading campaign",
  atlas: "Loading map",
  tiles: "Loading map",
};

export function AtlasLoading({ stage }: { stage: Exclude<LoadStage, "ready"> }) {
  return (
    <div className="atlas-loading" role="status">
      <div>
        <Navigation size={17} fill="currentColor" aria-hidden="true" />
        {messages[stage]}…
      </div>
    </div>
  );
}
