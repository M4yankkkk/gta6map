import {
  Cpu,
  Eye,
  Globe,
  KeyRound,
  Puzzle,
  Search,
  Terminal,
} from "lucide-react";
import type { Category, Difficulty } from "../../types/competition";

const CATEGORY_META: Record<
  Category,
  { label: string; colorClass: string; Icon: typeof Globe }
> = {
  web: {
    label: "Web",
    colorClass: "border-[#2dd4bf]/40 bg-[#2dd4bf]/10 text-[#2dd4bf]",
    Icon: Globe,
  },
  crypto: {
    label: "Cryptography",
    colorClass: "border-[#f5b942]/40 bg-[#f5b942]/10 text-[#f5b942]",
    Icon: KeyRound,
  },
  forensics: {
    label: "Forensics",
    colorClass: "border-sky-400/40 bg-sky-400/10 text-sky-300",
    Icon: Search,
  },
  rev: {
    label: "Reverse Eng",
    colorClass: "border-purple-400/40 bg-purple-400/10 text-purple-300",
    Icon: Cpu,
  },
  pwn: {
    label: "Pwn",
    colorClass: "border-[#ff4f8b]/40 bg-[#ff4f8b]/10 text-[#ff4f8b]",
    Icon: Terminal,
  },
  osint: {
    label: "OSINT",
    colorClass: "border-emerald-400/40 bg-emerald-400/10 text-emerald-300",
    Icon: Eye,
  },
  misc: {
    label: "Misc",
    colorClass: "border-orange-400/40 bg-orange-400/10 text-orange-300",
    Icon: Puzzle,
  },
};

export function CategoryBadge({ category }: { category: Category }) {
  const { label, colorClass, Icon } = CATEGORY_META[category];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-xs font-medium ${colorClass}`}
    >
      <Icon className="h-3.5 w-3.5" aria-hidden="true" />
      <span>{label}</span>
    </span>
  );
}

const DIFFICULTY_STYLES: Record<Difficulty, string> = {
  easy: "text-emerald-300 border-emerald-400/30 bg-emerald-400/10",
  medium: "text-amber-300 border-amber-400/30 bg-amber-400/10",
  hard: "text-orange-300 border-orange-400/30 bg-orange-400/10",
  expert: "text-[#ff4f8b] border-[#ff4f8b]/40 bg-[#ff4f8b]/10",
};

export function DifficultyBadge({ difficulty }: { difficulty: Difficulty }) {
  return (
    <span
      className={`inline-flex items-center rounded-md border px-2 py-0.5 font-mono-tech text-[11px] uppercase tracking-wider ${DIFFICULTY_STYLES[difficulty]}`}
    >
      {difficulty}
    </span>
  );
}

export function getCategoryLabel(category: Category): string {
  return CATEGORY_META[category].label;
}

