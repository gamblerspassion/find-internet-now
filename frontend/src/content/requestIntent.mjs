/** Translate customer intent into the existing order request's choices. */
export function needForIntent(intent) {
  return ({ moving: "moving", "lower-bill": "cheaper", disconnected: "no-service" })[intent] || "new-service";
}
