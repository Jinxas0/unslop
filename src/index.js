import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const skillFile = join(dirname(fileURLToPath(import.meta.url)), "..", "skills", "unslop", "SKILL.md");

export function parseSkill(text) {
  const match = /^---\r?\n([\s\S]*?)\r?\n---[ \t]*\r?\n?/.exec(text);
  if (!match) throw new Error("unslop: SKILL.md is missing its frontmatter");
  const header = match[1];
  const value = (key) => {
    const field = new RegExp(`^${key}:[ \\t]*(.*)$`, "m").exec(header);
    return field ? field[1].trim().replace(/^(['"])(.*)\1$/, "$2") : undefined;
  };
  return {
    name: value("name") ?? "unslop",
    description: value("description") ?? "",
    content: text.slice(match[0].length).replace(/^(?:[ \t]*\r?\n)+/, ""),
  };
}

export function loadSkill(file = skillFile) {
  return { ...parseSkill(readFileSync(file, "utf8")), path: file };
}

export default {
  id: "unslop",
  async setup(ctx) {
    const skill = loadSkill();
    await ctx.skill.transform((editor) => {
      editor.add({
        id: "unslop",
        name: skill.name,
        description: skill.description,
        path: skill.path,
        content: skill.content,
      });
    });
    await ctx.command.transform((editor) => {
      editor.add({
        name: "unslop",
        description: "Turn vibecoded, AI-looking UI into a designed interface",
        execute: async ({ sessionID, prompt, delivery }) => {
          await ctx.session.prompt({
            ...prompt,
            sessionID,
            delivery,
            text: prompt.text,
            skills: [{ id: "unslop" }],
          });
        },
      });
    });
  },
};
