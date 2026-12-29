import assert from "node:assert/strict";
import { isFollowUp, subjectWords, heuristicAdapt, topicKey } from "../lib/adapt";
import { matchTopic, isMath, mathGeo } from "../lib/topics";
import { ruleScene } from "../lib/scene3dRules";
import { speechText, stripMarkers, extractChips, segments } from "../lib/speech";
import { checkEquation, checkExpression, numbersMatch } from "../lib/mathcheck";
import { checkVisual } from "../lib/visualcheck";
import { normalizeMathMd, mathPlainFallback, mathAriaLabel, cleanGeneratedSpelling, ensureDistinctPrimes, cleanTextRecord } from "../lib/mathFmt";
import { t as i18n, quickQsFor } from "../lib/i18n";
import { sessionsMerge, sessionsDelete, sessionsLoad, mistakeAdd, mistakesGet, mistakeResolve, reviewSchedule, reviewsGet, reviewMarkDone, profileSaveSlot, profilesList, profileDeleteSlot } from "../lib/v18store";

// 1. Topic matching (including solar cell vs animal cell fix)
assert.equal(matchTopic("How does the human heart work?"), "heart");
assert.equal(matchTopic("How does a solar cell work?"), "solarpanel");
assert.equal(matchTopic("What is an electric cell?"), null);
assert.equal(ruleScene("What is an electric cell?", "", "English")?.preset, "battery");
assert.equal(matchTopic("Explain parts of a plant"), null);
assert.equal(ruleScene("Explain parts of a plant", "", "English")?.preset, "plant");
assert.equal(ruleScene("Explain a first class lever", "", "English")?.preset, "lever");
assert.equal(matchTopic("Explain animal cell structure"), "cell");
assert.equal(matchTopic("What is cellular respiration?"), null); // not lungs
assert.equal(matchTopic("Explain how a car works"), "car");
assert.equal(matchTopic("Explain how a motor car works"), "car");
assert.equal(matchTopic("How does a motorcycle work?"), null);
assert.equal(matchTopic("How does a car engine work?"), "engine");
assert.equal(matchTopic("How does an airplane fly?"), "airplane");
assert.equal(matchTopic("Taj Mahal architecture"), "tajmahal");
assert.equal(matchTopic("What is carbon?"), null); // "car" must not match "carbon"
assert.equal(matchTopic("How does a steam turbine generate electricity?"), null); // "gene" must not match "generate"

// 2. Maths routing
assert.equal(isMath("Solve 2x + 5 = 15"), true);
assert.equal(isMath("6CO2 + 6H2O -> C6H12O6 + 6O2"), false);
assert.equal(mathGeo("Find the area of a triangle with base 6 and height 4"), true);

// 3. Follow-up & topic change detection (stale model prevention)
assert.equal(isFollowUp("explain in more detail", "How does the human heart work?"), true);
assert.equal(isFollowUp("vadhu deep ma samjavo", "How does the human heart work?"), true);
assert.equal(isFollowUp("What is pH?", "How does the human heart work?"), false);
assert.equal(isFollowUp("Explain the brain", "How does the human heart work?"), false);
assert.equal(isFollowUp("What is AC and DC?", "How does the human heart work?"), false);
assert.ok(subjectWords("What is pH?").includes("ph"));

// 4. Adaptive confusion detection
assert.equal(heuristicAdapt("samajh nahi aaya"), "confused");
assert.equal(heuristicAdapt("draw a diagram of this"), "draw");

// 5. Rule-based 3D scenes
assert.equal(ruleScene("Explain the layers of the Earth", "", "English")?.preset, "earth_layers");
assert.equal(ruleScene("Bohr model of carbon atom", "", "English")?.preset, "bohr_atom");
assert.equal(ruleScene("Explain how a car works", "", "English")?.preset, "car");
assert.equal(ruleScene("Explain Vidhansabha", "", "English")?.preset, "vidhansabha");
assert.equal(ruleScene("How does a rocket launch?", "", "English")?.preset, "rocket");
assert.equal(ruleScene("Explain an airplane", "", "English")?.preset, "airplane");
assert.equal(ruleScene("Taj Mahal architecture", "", "English")?.preset, "taj_mahal");
assert.equal(ruleScene("Explain how a helicopter flies", "", "English")?.preset, "helicopter");
assert.equal(ruleScene("How does a DSLR camera work?", "", "English")?.preset, "camera");
assert.equal(ruleScene("How does a submarine dive and float?", "", "English")?.preset, "submarine");
assert.equal(ruleScene("How does an electric circuit with a battery and bulb work?", "", "English")?.preset, "electric_circuit");
assert.equal(ruleScene("Explain the water cycle", "", "English")?.preset, "water_cycle");
assert.equal(ruleScene("Explain photosynthesis", "", "English")?.preset, "photosynthesis");
assert.equal(ruleScene("Explain light refraction through a glass prism", "", "English")?.preset, "optics");
assert.equal(matchTopic("How does a laptop computer work?"), "laptop");
assert.equal(matchTopic("How does a guitar produce sound?"), "guitar");
assert.equal(matchTopic("Explain parts of a pulley"), null);
assert.equal(ruleScene("Explain parts of a pulley", "", "English")?.preset, "pulley");
assert.equal(matchTopic("Horseshoe magnet field"), "magnet");
assert.equal(ruleScene("Horseshoe magnet field", "", "English"), null);

// 6. Speech & marker stripping
assert.equal(stripMarkers("Look at [[part:aorta]] the **aorta**.\n[[chips:Try quiz | Example]]"), "Look at the **aorta**.");
assert.deepEqual(extractChips("Explanation.\n[[chips:One | Two | Three]]"), ["One", "Two", "Three"]);
assert.ok(!speechText("2H_2 + O_2 -> 2H_2O", "en").includes("_"));
assert.ok(segments("First sentence. Second sentence.", 120, "en").length >= 1);

// 7. Maths & visual validation
assert.equal(checkEquation("2x + 5 = 15", "x", ["5"]), true);
assert.equal(checkEquation("2x + 5 = 15", "x", ["4"]), false);
assert.equal(checkExpression("3 * 4 + 2", "14"), true);
assert.equal(numbersMatch("The current is 2.5 A", 2.5, "A").value, true);

const chk = checkVisual({
  template: "chemistry",
  equation: "H_2 + O_2 -> H_2O",
  lines: [{ latex: "2 + 3 = 6", step: "s1" }],
});
assert.ok(chk.notes.includes("equation-balanced"));
assert.ok(chk.notes.includes("math:1"));
assert.equal(topicKey("Explain photosynthesis"), "photosynthesis");

// 8. PDF #04/#05/#06: Math formatting, Unicode fallback, spelling & HCF distinct-primes guard
assert.equal(normalizeMathMd("Find a^2b^2 and \\sqrt{5}"), "Find $a^2b^2$ and $\\sqrt{5}$");
assert.equal(normalizeMathMd("Already $a^2b^2$ and A \\rightarrow B"), "Already $a^2b^2$ and A $\\rightarrow$ B");
assert.ok(mathPlainFallback("$\\sqrt{5} + a^2b^2$").includes("√5"));
assert.ok(mathPlainFallback("$\\sqrt{5} + a^2b^2$").includes("²"));
assert.ok((mathAriaLabel("$\\frac{1}{2} + x^2$") || "").includes("over"));
assert.equal(cleanGeneratedSpelling("Vector Subraction and eqation"), "Vector Subtraction and equation");
assert.equal(ensureDistinctPrimes("If a and b are prime numbers, find HCF(a, b)"), "If a and b are distinct prime numbers, find HCF(a, b)");
assert.equal(ensureDistinctPrimes("If a and b are distinct prime numbers, find LCM(a, b)"), "If a and b are distinct prime numbers, find LCM(a, b)");
const rec = cleanTextRecord({ q: "Vector Subraction with prime numbers a and b for HCF", options: ["Chemcial"] });
assert.ok(rec.q.includes("Subtraction") && rec.q.includes("distinct prime numbers"));
assert.equal(rec.options[0], "Chemical");

// 9. PDF #10/#22/#24: Grade-tiered Quick Practice & UI localization parity
assert.notEqual(quickQsFor("en", 1)[0].q, quickQsFor("en", 10)[0].q);
assert.notEqual(quickQsFor("gu", 3)[0].q, quickQsFor("gu", 10)[0].q);
for (const lg of ["en", "gu", "hi"] as const) {
  const dict = i18n(lg);
  assert.ok(dict.namePh.length > 0);
  assert.ok(dict.localNote.length > 20);
  assert.ok(quickQsFor(lg, 1).length >= 4);
}

// 10. PDF #29, F05, F06, F08: Multi-tab session merge, Mistake Notebook, Spaced Review, Profiles
const mem = new Map<string, string>();
(globalThis as any).localStorage = {
  getItem: (k: string) => mem.get(k) ?? null,
  setItem: (k: string, v: string) => { mem.set(k, String(v)); },
  removeItem: (k: string) => { mem.delete(k); },
};
const sTab1 = [{ id: "c1", title: "Tab 1 Heart", at: 1000, messages: [{ id: "1", role: "student" as const, text: "Heart", at: 1000 }, { id: "2", role: "teacher" as const, text: "Ans 1", at: 1001 }] }];
const sTab2 = [{ id: "c2", title: "Tab 2 Car", at: 2000, messages: [{ id: "3", role: "student" as const, text: "Car", at: 2000 }, { id: "4", role: "teacher" as const, text: "Ans 2", at: 2001 }] }];
sessionsMerge(sTab1);
const merged = sessionsMerge(sTab2);
assert.equal(merged.length, 2);
assert.ok(merged.some(s => s.id === "c1") && merged.some(s => s.id === "c2"));
assert.equal(sessionsDelete("c1").length, 1);
assert.equal(sessionsLoad()[0].id, "c2");

const prof = { name: "Arya", grade: "8", board: "GSEB", language: "Gujarati", uiLanguage: "English" as const };
profileSaveSlot(prof);
profileSaveSlot({ ...prof, grade: "2", name: "Kavy" });
assert.equal(profilesList().length, 2);
assert.equal(profileDeleteSlot("kavy::2").length, 1);

mistakeAdd(prof, { id: "m1", subject: "maths", ch: 1, q: "2+2?", yourAns: "5", correctAns: "4", kind: "wrong" });
assert.equal(mistakesGet(prof).length, 1);
assert.equal(mistakeResolve(prof, "m1").length, 0);

reviewSchedule(prof, { id: "r1", book: "GSEB|8|en|science", ch: 1, sec: "1.1", title: "Crop", days: 1 });
assert.equal(reviewsGet(prof).length, 1);
assert.equal(reviewMarkDone(prof, "r1").length, 0);

console.log("All Mitra unit/regression checks passed!");
