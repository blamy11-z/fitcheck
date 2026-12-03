import { mount } from "svelte";
import "./app.css";
import App from "./App.svelte";
import { initAuth } from "./lib/auth";
import { app } from "./lib/state.svelte";

await initAuth();
await app.load();
// a sign-in round trip returns to the page it started on
const back = new URLSearchParams(location.search).get("state");
if (back?.startsWith("#/")) history.replaceState(null, "", location.pathname + back);

mount(App, { target: document.getElementById("app")! });
if (import.meta.env.DEV) (window as any).fitcheck = app;
