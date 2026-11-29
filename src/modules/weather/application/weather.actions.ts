// Button actions of the weather module. The service creates them,
// presentation routes and parses them, so the format lives in one place.

const CITY_ACTION_PREFIX = 'weather:city:'

// Matches actions created by toCityAction.
export const CITY_ACTION_PATTERN = /^weather:city:[a-z-]+$/

export function toCityAction(cityId: string): string {
  return `${CITY_ACTION_PREFIX}${cityId}`
}

export function parseCityAction(action: string): string | null {
  return CITY_ACTION_PATTERN.test(action) ? action.slice(CITY_ACTION_PREFIX.length) : null
}
