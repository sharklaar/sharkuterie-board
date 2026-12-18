import assert from "node:assert/strict";
import { test } from "node:test";
import { readFile } from "node:fs/promises";

const source = await readFile(new URL("../public/js/ingredient-quantity.js", import.meta.url));
const { recipeScaler } = await import(`data:text/javascript;base64,${source.toString("base64")}`);

test("every section needs measurable quantities", () => {
  assert.equal(recipeScaler([]), null);
  for (const quantity of [null, "", " ", "to taste", "1/0", "2g + 1g", "1e999"]) {
    assert.equal(recipeScaler([{ quantity: "100g" }, { section: "Sauce", quantity }]), null);
  }
});

test("scales from the base and restores original formatting across sections", () => {
  const original = ["200g", "1 1/2 cups", "¼ tsp", "2–3 cloves", "2 x 400g", "2 to 3 boxes", "0,5kg", "⅓", "~100ml"];
  const ingredients = original.map((quantity, i) => ({ quantity, section: i < 2 ? "Soup" : "Sauce" }));
  const scale = recipeScaler(ingredients);
  assert.deepEqual(scale(0.5), ["100g", "¾ cups", "⅛ tsp", "1–1½ cloves", "1 x 400g", "1 to 1½ boxes", "¼kg", "⅙", "~50ml"]);
  assert.deepEqual(scale(5), ["1000g", "7½ cups", "1¼ tsp", "10–15 cloves", "10 x 400g", "10 to 15 boxes", "2½kg", "1⅔", "~500ml"]);
  assert.equal(scale(1.25)[0], "250g");
  assert.deepEqual(scale(1), original);
  assert.deepEqual(ingredients.map(item => item.quantity), original);
});
