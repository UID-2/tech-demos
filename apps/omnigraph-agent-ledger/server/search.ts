import type { SearchScope } from "./types.ts";

export function searchQueryName(scope: SearchScope, onlyMatches: boolean): string {
  switch (scope) {
    case "tickets":
      return onlyMatches ? "search_tickets_match" : "search_tickets";
    case "spec":
      return onlyMatches ? "search_spec_tickets_match" : "search_spec_tickets";
    case "run":
      return onlyMatches ? "search_run_tickets_match" : "search_run_tickets";
    default: {
      const exhaustive: never = scope;
      throw new Error(`Unhandled search scope: ${exhaustive}`);
    }
  }
}
