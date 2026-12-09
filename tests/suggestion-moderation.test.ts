import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";

import { moderateSuggestion } from "@/lib/suggestion-moderation";

describe("lib/suggestion-moderation", () => {
  const originalKey = process.env.TYPESAFE_API_KEY;

  before(() => {
    delete process.env.TYPESAFE_API_KEY;
  });

  after(() => {
    if (originalKey === undefined) {
      delete process.env.TYPESAFE_API_KEY;
    } else {
      process.env.TYPESAFE_API_KEY = originalKey;
    }
  });

  it("allows detailed real suggestions containing repeated stop words", async () => {
    const idea =
      "A keyboard-first command drawer that opens from the bottom of the screen and lets the user filter the list, " +
      "select the active item, preview the action with the keyboard, and confirm the result without leaving the flow. " +
      "The trigger can sit in the header and the footer of the app so the visitor can reach the drawer from the top or the bottom.";

    const verdict = await moderateSuggestion({
      idea,
      references: "https://akoder.xyz/components/command-palette",
      name: "@builder",
    });

    assert.equal(verdict.action, "allow");
    assert.equal(verdict.reason, undefined);
  });

  it("blocks repeated content-word spam", async () => {
    const idea =
      "widget alpha widget beta widget gamma widget delta widget epsilon widget zeta widget eta widget theta widget iota";

    const verdict = await moderateSuggestion({
      idea,
      references: "",
      name: "@spammer",
    });

    assert.equal(verdict.action, "reject");
    assert.equal(verdict.reason, "spam");
    assert.match(verdict.summary, /word repetition/i);
  });

  it("blocks whitespace-separated and punctuation-separated consecutive repeats", async () => {
    const whitespaceVerdict = await moderateSuggestion({
      idea: "Please add toggle toggle toggle toggle toggle soon",
      references: "",
      name: "@spammer",
    });
    assert.equal(whitespaceVerdict.action, "reject");
    assert.equal(whitespaceVerdict.reason, "spam");

    const punctuationVerdict = await moderateSuggestion({
      idea: "check: modal, modal! modal. modal; modal",
      references: "",
      name: "@spammer",
    });
    assert.equal(punctuationVerdict.action, "reject");
    assert.equal(punctuationVerdict.reason, "spam");
  });

  it("blocks spam vocabulary keywords", async () => {
    const verdict = await moderateSuggestion({
      idea: "Check out our best SEO services and join our Telegram channel for deals",
      references: "",
      name: "@promo",
    });

    assert.equal(verdict.action, "reject");
    assert.equal(verdict.reason, "spam");
    assert.match(verdict.summary, /spam vocabulary/i);
  });

  it("blocks URL floods, character runs, and shouting", async () => {
    const urlFlood = await moderateSuggestion({
      idea: "Build a link preview card for https://a.test https://b.test https://c.test https://d.test",
      references: "https://e.test https://f.test https://g.test",
      name: "@links",
    });
    assert.equal(urlFlood.action, "reject");
    assert.equal(urlFlood.reason, "spam");
    assert.match(urlFlood.summary, /7 links/);

    const charRun = await moderateSuggestion({
      idea: "A cool button that goes booooooom when clicked",
      references: "",
      name: "@mash",
    });
    assert.equal(charRun.action, "reject");
    assert.equal(charRun.reason, "spam");

    const shouting = await moderateSuggestion({
      idea: "PLEASE BUILD A GIANT ANNOUNCEMENT BANNER COMPONENT RIGHT NOW FOR EVERYONE",
      references: "",
      name: "@loud",
    });
    assert.equal(shouting.action, "reject");
    assert.equal(shouting.reason, "spam");
  });
});
