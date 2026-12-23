import { describe, expect, it } from "vitest";
import {
  addTopic,
  changeTopic,
  cleanContent,
  createContent,
  findProblems,
  isSameContent,
  removeTopic,
  shareEvenly,
  totalWeight,
} from "./content";

const empty = createContent({ level: "middle", language: "en" });
const firstId = empty.template.topics[0]!.id;
const valid = {
  ...empty,
  title: "Backend",
  template: changeTopic(empty.template, firstId, { skill: "SQL" }),
};

describe("topics", () => {
  it("keep their ids, and a new one gets an id that the Backend accepts", () => {
    const template = addTopic(changeTopic(valid.template, firstId, { skill: "Databases" }));
    const [first, second] = template.topics;
    expect(first?.id).toBe(firstId);
    expect(second?.id).toMatch(/^[a-z0-9][a-z0-9_-]{0,63}$/);
    expect(second?.id).not.toBe(firstId);
  });

  it("take their questions with them", () => {
    const template = addTopic(valid.template);
    const second = template.topics[1]!.id;
    const custom_questions = [firstId, second].map((focus_id) => ({
      focus_id,
      text: "Why?",
      required: false,
    }));
    const left = removeTopic({ ...template, custom_questions }, second);
    expect(left.topics.map(({ id }) => id)).toEqual([firstId]);
    expect(left.custom_questions?.map(({ focus_id }) => focus_id)).toEqual([firstId]);
  });

  it("share 100 even when it does not divide", () => {
    const { topics } = addTopic(addTopic(valid.template));
    const shared = shareEvenly(topics);
    expect(shared.map(({ weight }) => weight)).toEqual([34, 33, 33]);
    expect(totalWeight(shared)).toBe(100);
  });
});

describe("findProblems", () => {
  it("accepts a complete template", () => {
    expect(findProblems(valid)).toEqual([]);
  });

  it("names a missing title and topic", () => {
    expect(findProblems(empty)).toEqual(["template.problem.title", "template.problem.topicName"]);
  });

  it("asks for 100 in total and a required topic", () => {
    const template = changeTopic(valid.template, firstId, { weight: 90, required: false });
    expect(findProblems({ ...valid, template })).toEqual([
      "template.problem.total",
      "template.problem.required",
    ]);
  });

  it("refuses a fraction of a percent", () => {
    const template = changeTopic(valid.template, firstId, { weight: 99.5 });
    expect(findProblems({ ...valid, template })).toContain("template.problem.weight");
  });
});

describe("content", () => {
  it("loses the empty lines", () => {
    const template = changeTopic(valid.template, firstId, { must_cover: [" Indexes ", "", " "] });
    expect(cleanContent({ ...valid, template }).template.topics[0]?.must_cover).toEqual([
      "Indexes",
    ]);
  });

  it("is the same in another order of the fields", () => {
    const { title, description, template } = valid;
    const reordered = Object.fromEntries(Object.entries(template).reverse()) as typeof template;
    expect(isSameContent(valid, { template: reordered, description, title })).toBe(true);
    expect(isSameContent(valid, { ...valid, title: "Other" })).toBe(false);
  });
});
