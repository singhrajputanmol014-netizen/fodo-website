/* FODO v56.7: every admin email has its own data (Lead Intelligence leads, calls, outreach; Client Emails clients and sends;
   Bulk pitch and Email campaigns). The admin router builds a scope from the signed-in email and passes it on the env object
   (env.__scope = { email, sup, view }); each module adds these filters to its queries.
   - A person sees and changes only rows whose owner_email is their own email.
   - SUPER_OWNER (the main owner) may see everyone's rows: view null = all, or one chosen email (header x-fodo-view).
   - No scope (background jobs) = no filter; new rows then belong to SUPER_OWNER unless the job gives its own scope.
   The email values come from the session (or a validated header) and are written as escaped SQL literals so the existing
   numbered ?1..?n parameters of every query stay untouched. */
export const SUPER_OWNER = "anmol@fodo.co.in";
export const okEmail = (e) => /^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/.test(String(e || ""));
export function scopeFor(email, as) {
  email = String(email || "").toLowerCase().trim(); const sup = email === SUPER_OWNER; let view = email;
  if (sup) { const a = String(as || "").toLowerCase().trim(); view = a === "mine" ? email : okEmail(a) ? a : null; }
  return { email, sup, view };
}
export const withScope = (env, S) => Object.assign({}, env, { __scope: S });
export const scopeOf = (env) => (env && env.__scope) || null;
export const sq = (v) => "'" + String(v).replace(/'/g, "''") + "'";
/* who owns a row created now */
export const ownerOf = (env) => { const S = scopeOf(env); return S && S.email ? S.email : SUPER_OWNER; };
/* "this row belongs to e": a row with no owner (written before v56.7, or straight into the table) is the main owner's */
export const ownIs = (a, e) => { const c = (a ? a + "." : "") + "owner_email"; return e === SUPER_OWNER ? "COALESCE(" + c + "," + sq(SUPER_OWNER) + ")=" + sq(e) : c + "=" + sq(e); };
/* the email whose rows a list shows (null = everyone) */
export const viewEmail = (env) => { const S = scopeOf(env); return S ? (S.sup ? S.view : S.email) : null; };
/* list filter: what this person asked to see (everyone except the main owner: only their own) */
export const vw = (env, a) => { const e = viewEmail(env); return e ? ownIs(a, e) : ""; };
/* record filter: the main owner may open any row; everyone else only their own */
export const acc = (env, a) => { const S = scopeOf(env); return S && !S.sup ? ownIs(a, S.email) : ""; };
export const AND = (c) => (c ? " AND " + c : "");
export const WHR = (c) => (c ? " WHERE " + c : "");
