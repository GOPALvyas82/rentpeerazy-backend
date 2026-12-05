// We currently only serve Rajasthan (id 1) / Jaipur (id 1 in the
// location-master data). Centralizing the IDs here means every page that
// pre-selects a location (home search, post-property forms, etc.) only
// needs to change in one place once more cities are onboarded.
//
// These are used directly as each page's initial state/city selection
// (e.g. `useState(searchParams.get("stateId") ?? DEFAULT_STATE_ID)`)
// instead of waiting for /locations/states and /locations/cities to
// respond and then matching "Rajasthan"/"Jaipur" by name — that name-match
// approach worked, but left the field showing "Select state" for a moment
// on every load until the API responded. Setting the known ID up front
// means the dropdown already has the right value the instant its options
// arrive, with no flash and no extra effect/ref bookkeeping.
export const DEFAULT_STATE_ID = "1";
export const DEFAULT_CITY_ID = "1";