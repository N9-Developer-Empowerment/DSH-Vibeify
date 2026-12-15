// Keep the host lifecycle testable from a fresh installer archive. Only the
// plugin entry point needs the profile's installed settings schema.
export { Config } from "./settings.js";
export { apply, inject, name, socialDeskQueuePath } from "./host.js";
