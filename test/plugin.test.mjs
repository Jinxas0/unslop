import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import plugin from "../src/index.js";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

function fakeContext() {
  const skill = {};
  const command = {};
  const prompts = [];
  return {
    skill,
    command,
    prompts,
    ctx: {
      skill: { transform: async (edit) => edit({ add: (value) => (skill.registered = value) }) },
      command: { transform: async (edit) => edit({ add: (value) => (command.registered = value) }) },
      session: { prompt: async (input) => prompts.push(input) },
    },
  };
}

test("registers the unslop skill from SKILL.md", async () => {
  const fake = fakeContext();
  await plugin.setup(fake.ctx);
  const skill = fake.skill.registered;
  assert.equal(skill.id, "unslop");
  assert.equal(skill.name, "unslop");
  assert.equal(skill.path, join(root, "skills", "unslop", "SKILL.md"));
  assert.match(skill.description, /designed interface/);
  assert.match(skill.content, /^# Unslop/);
  const raw = readFileSync(skill.path, "utf8");
  assert.equal(skill.content, raw.replace(/^---\r?\n[\s\S]*?\r?\n---[ \t]*\r?\n(?:[ \t]*\r?\n)*/, ""));
});

test("registers a /unslop command that sends the prompt with the skill attached", async () => {
  const fake = fakeContext();
  await plugin.setup(fake.ctx);
  const command = fake.command.registered;
  assert.equal(command.name, "unslop");
  await command.execute({
    sessionID: "ses_test",
    prompt: { text: "my dashboard" },
    delivery: "queue",
  });
  assert.deepEqual(fake.prompts, [
    {
      text: "my dashboard",
      sessionID: "ses_test",
      delivery: "queue",
      skills: [{ id: "unslop" }],
    },
  ]);
});
