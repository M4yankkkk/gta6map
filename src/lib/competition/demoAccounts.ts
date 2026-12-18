// Demo only. A browser profile hosts mock crews and each tab selects a player.
// Production authentication, membership and standings belong to CTFd.
interface Player {
  name: string;
  salt: string;
  verifier: string;
  crewId: string;
}
interface Crew { id: string; name: string }
interface Directory { players: Player[]; crews: Crew[] }

export const DIRECTORY = "sherlocked.demo-directory.v1";
const SESSION = "sherlocked.demo-player.v1";

export function directory(): Directory {
  try {
    const data = JSON.parse(localStorage.getItem(DIRECTORY) ?? "null");
    if (Array.isArray(data?.players) && Array.isArray(data?.crews)) return data;
  } catch { /* Guest mode works without storage. */ }
  return { players: [], crews: [] };
}

export function activePlayer() {
  try {
    const name = sessionStorage.getItem(SESSION);
    return name ? directory().players.find(p => p.name === name) : undefined;
  } catch { return undefined; }
}

export function crewKey(key: string, id = activePlayer()?.crewId) {
  return id ? `${key}.${id}` : key;
}

async function verifier(password: string, salt: string) {
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey("raw", encoder.encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({
    name: "PBKDF2", hash: "SHA-256", salt: encoder.encode(salt), iterations: 600000,
  }, key, 256);
  return btoa(String.fromCharCode(...new Uint8Array(bits)));
}

export async function enterDemo(name: string, password: string, registration?: { crew: string; join: boolean }) {
  if (!crypto.subtle) throw new Error("Open the demo on HTTPS or localhost.");
  const matches = (player: Player) => player.name.toLowerCase() === name.toLowerCase();
  if (!name || !password.trim()) throw new Error("Enter a username and demo password.");
  if (registration) {
    const salt = crypto.randomUUID();
    const hash = await verifier(password, salt);
    const data = directory();
    if (data.players.some(matches)) throw new Error("This username is already registered in this browser.");
    const value = registration.crew.trim();
    if (!value) throw new Error("Enter a crew name or invite code.");
    let crew = data.crews.find(c => c.id === value.toUpperCase());
    if (registration.join) {
      if (!crew) throw new Error("No crew in this browser matches that code.");
    } else {
      if (data.crews.some(c => c.name.toLowerCase() === value.toLowerCase())) throw new Error("That crew name is taken.");
      crew = { id: crypto.randomUUID().slice(0, 8).toUpperCase(), name: value };
      data.crews.push(crew);
    }
    data.players.push({ name, salt, verifier: hash, crewId: crew.id });
    localStorage.setItem(DIRECTORY, JSON.stringify(data));
  } else {
    const player = directory().players.find(matches);
    if (!player || await verifier(password, player.salt) !== player.verifier) {
      throw new Error("Check your username and demo password, or register in this browser.");
    }
    name = player.name;
  }
  sessionStorage.setItem(SESSION, name);
}

export function leaveDemo() {
  sessionStorage.removeItem(SESSION);
}
