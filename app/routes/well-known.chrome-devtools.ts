// Chrome DevTools probes this URL on every page load while open. With no
// matching route, React Router logs a "No route matches URL" stack trace to
// the dev server each time. Answer with a plain 404 so the probe is handled
// without noise. We deliberately don't serve the DevTools workspace JSON: it
// would expose a local filesystem path.
export function loader() {
  return new Response(null, { status: 404 });
}
