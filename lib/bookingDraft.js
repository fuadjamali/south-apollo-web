// What a visitor has typed about the patient, carried to the next doctor when they change doctor on the request page.
// Held in this browser tab's memory only: never stored, gone on reload, and only handed on by the doctor box.

let latest = null;
let carried = null;

export function noteDraft(fields) {
  latest = fields;
}

export function carryDraft() {
  carried = latest;
}

export const carriedDraft = () => carried;

export function clearCarriedDraft() {
  carried = null;
}
