// FR-ACC-05: the studio whose link a client signed up on. Kept in this browser until their first
// login, when the member page sends it to the booking function, which links or creates the member.
const KEY = "pulse:join-studio";

export function rememberJoinStudio(studioId: string): void {
  try { localStorage.setItem(KEY, studioId); } catch { /* storage blocked: the desk can still link them */ }
}

export function joinStudio(): string {
  try { return localStorage.getItem(KEY) ?? ""; } catch { return ""; }
}

export function forgetJoinStudio(): void {
  try { localStorage.removeItem(KEY); } catch { /* nothing to clear */ }
}
