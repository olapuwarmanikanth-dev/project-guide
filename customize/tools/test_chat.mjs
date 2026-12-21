// Checks for the chat's built-in rules. Run: node customize/tools/test_chat.mjs
import assert from "node:assert/strict";
import * as C from "../chat.js";

const all = C.understand("Name it CaseDesk for Northwind Legal, green colour, roles Partner, Manager, Associate, Client. Stages Intake, Working, Partner review, Closed. Add fields client reference, billable hours, court date and matter type (Contract, Property, Other)").update;
assert.equal(all.app_name, "CaseDesk");
assert.equal(all.company_name, "Northwind Legal");
assert.equal(all.accent, "#0b6e4f");
assert.deepEqual(all.roles, { owner: "Partner", admin: "Manager", member: "Associate", viewer: "Client" });
assert.deepEqual(all.statuses, { todo: "Intake", in_progress: "Working", in_review: "Partner review", done: "Closed" });
assert.deepEqual(all.task_fields.map((f) => [f.key, f.type]), [["client_reference", "text"], ["billable_hours", "number"], ["court_date", "date"], ["matter_type", "select"]]);
assert.deepEqual(all.task_fields[3].options, ["Contract", "Property", "Other"]);

assert.deepEqual(C.understand("I want an app called ShopTrack for my company Sri Ram Traders with blue theme").update,
  { app_name: "ShopTrack", company_name: "Sri Ram Traders", ...C.colourPair("#1d4ed8") });
assert.deepEqual(C.understand("CaseDesk", "app_name").update, { app_name: "CaseDesk" });
assert.equal(C.understand("skip", "company_name").skipped, "company_name");
const f = C.understand("patient phone number, appointment date, fee amount, department (Cardiology / ENT / General)", "task_fields").update.task_fields;
assert.deepEqual(f.map((x) => x.type), ["text", "date", "number", "select"]);
assert.deepEqual(f[3].options, ["Cardiology", "ENT", "General"]);
assert.equal(C.understand("Doctor, Nurse, Staff, Patient, Visitor", "roles").update._extraRoles, 1);

// Every named colour and any custom colour pass both contrast checks used by the customizer.
for (const hex of [...Object.values(C.COLOURS), "#ffcc00", "#ffffff", "#000000", "#00ff00"]) {
  const p = C.colourPair(hex);
  assert.ok(C.contrast(p.accent, "#ffffff") >= 4.5, `${hex} light`);
  assert.ok(C.contrast(p.accent_dark, "#171d24") >= 4.5, `${hex} dark`);
}
// Grounding guard for a local AI's answers.
assert.equal(C.mentions("make it purple please", "purple"), true);
assert.equal(C.mentions("make it purple please", "TaskMaster"), false);
assert.equal(C.mentionsWords("record the patient phone number", "Patient Phone Number"), true);
// Field keys are valid and never reserved.
assert.equal(C.keyFor("Status"), "custom_status");
assert.match(C.keyFor("2nd contact"), /^[a-z][a-z0-9_]*$/);
// A name that contains a keyword ("Field", "Colour") is still a name.
assert.deepEqual(C.understand("Field Desk", "app_name").update, { app_name: "Field Desk" });
assert.deepEqual(C.understand("Colour Studio", "app_name").update, { app_name: "Colour Studio" });
assert.equal(C.understand("Name it Field Desk, green colour", null).update.task_fields, undefined);
assert.equal(C.understand("Name it Field Desk, green colour", null).update.app_name, "Field Desk");
// Other languages: skip words, colour names, "and", and labels in their own script.
assert.equal(C.SKIP.test("వద్దు"), true);
assert.equal(C.SKIP.test("नहीं"), true);
assert.equal(C.parseColour("నీలం").name, "blue");
assert.equal(C.parseColour("ಹಸಿರು").name, "green");
assert.deepEqual(C.splitList("పని మరియు రివ్యూ, పూర్తి"), ["పని", "రివ్యూ", "పూర్తి"]);
assert.equal(C.understand("యజమాని, మేనేజర్, సిబ్బంది, అతిథి", "roles").update.roles.owner, "యజమాని");
assert.equal(C.mentions("పేరు రామ్ ట్రేడర్స్", "రామ్"), true);
console.log("chat rules: all checks passed");
