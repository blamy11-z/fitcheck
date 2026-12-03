// "Sign in with Hugging Face": a visitor's own account gives them a bigger free GPU allowance
// for FLUX 3 [klein]. On a static Hugging Face Space the OAuth app comes with the Space;
// elsewhere it needs VITE_HF_CLIENT_ID.
import { oauthHandleRedirectIfPresent, oauthLoginUrl } from "@huggingface/hub";
import { app } from "./state.svelte";

const KEY = "hf-session";
const CLIENT_ID = import.meta.env.VITE_HF_CLIENT_ID as string | undefined;
const SCOPES = "openid profile inference-api";

interface Session {
  token: string;
  name: string;
  picture?: string;
  expires: number;
}

function onSpace() {
  return !!(window as any).huggingface?.variables?.OAUTH_CLIENT_ID;
}

export function canSignIn() {
  return onSpace() || !!CLIENT_ID;
}

export async function initAuth() {
  try {
    const r = await oauthHandleRedirectIfPresent();
    if (r) {
      const s: Session = { token: r.accessToken, name: r.userInfo.preferred_username, picture: r.userInfo.picture, expires: r.accessTokenExpiresAt.getTime() };
      localStorage.setItem(KEY, JSON.stringify(s));
    }
  } catch (e) {
    console.warn("sign-in did not finish", e);
  }
  const raw = localStorage.getItem(KEY);
  if (!raw) return;
  const s = JSON.parse(raw) as Session;
  if (s.expires < Date.now() + 60_000) {
    localStorage.removeItem(KEY);
    return;
  }
  app.token = s.token;
  app.user = { name: s.name, picture: s.picture };
}

export async function signIn() {
  const redirectUrl = location.origin + location.pathname;
  window.location.href = await oauthLoginUrl({ clientId: onSpace() ? undefined : CLIENT_ID, scopes: SCOPES, redirectUrl, state: location.hash });
}

export function signOut() {
  localStorage.removeItem(KEY);
  app.token = undefined;
  app.user = undefined;
}

/** For people who prefer pasting an access token from their Hugging Face settings. */
export function useToken(token: string) {
  const s: Session = { token, name: "token", expires: Date.now() + 1000 * 60 * 60 * 24 * 30 };
  localStorage.setItem(KEY, JSON.stringify(s));
  app.token = token;
  app.user = { name: "your token" };
}
