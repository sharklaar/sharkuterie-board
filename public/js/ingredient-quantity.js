// Recipe style: compact measurement symbols, spaced countable items and words.
const compactUnits = new Set([
  "g", "kg", "mg", "µg", "μg", "ug", "ng",
  "l", "ml", "cl", "dl", "µl", "μl",
  "m", "cm", "mm", "km"
]);
const number = String.raw`(?:\d+\s+\d+\/\d+|\d+\/\d+|\d+(?:[.,]\d+)?(?:[eE][+-]?\d+)?[¼½¾⅓⅔⅙⅚⅛⅜⅝⅞]?|[¼½¾⅓⅔⅙⅚⅛⅜⅝⅞])`;
const amountAndUnit = new RegExp(`^(${number}(?:\\s*[-–—]\\s*${number})?)\\s*([\\p{L}]+)(.*)$`, "u");

export function formatIngredientQuantity(value) {
  if (value == null) return null;
  const quantity = String(value).trim();
  if (!quantity) return null;
  const match = quantity.match(amountAndUnit);
  if (!match) return quantity;
  const [, amount, unit, rest] = match;
  // Leave multipliers and prose ranges alone: "2 x 400g", "2 to 3 boxes".
  if (["x", "to"].includes(unit.toLowerCase())) return quantity;
  return `${amount}${compactUnits.has(unit.toLowerCase()) ? "" : " "}${unit}${rest}`;
}

const fractions = { "¼": 1/4, "½": 1/2, "¾": 3/4, "⅓": 1/3, "⅔": 2/3, "⅙": 1/6, "⅚": 5/6, "⅛": 1/8, "⅜": 3/8, "⅝": 5/8, "⅞": 7/8 };
const scalableAmount = new RegExp(
  `^([~≈]?\\s*)(${number})(?:(\\s*[-–—]\\s*|\\s+to\\s+)(${number}))?(\\s*(?:[\\p{L}]+(?:\\s+[\\p{L}]+)*|[x×]\\s*${number}\\s*[\\p{L}]+)?)$`, "iu"
);

function parseNumber(text) {
  const fraction = fractions[text.at(-1)];
  if (fraction) return Number(text.slice(0, -1).replace(",", ".")) + fraction;
  if (!text.includes("/")) return Number(text.replace(",", "."));
  const [denominator, numerator, whole = 0] = text.split(/[\s/]+/).reverse().map(Number);
  return whole + numerator / denominator;
}

function displayNumber(value) {
  const whole = Math.floor(value);
  for (const [symbol, fraction] of Object.entries(fractions)) {
    if (Math.abs(value - whole - fraction) < 1e-10) return (whole || "") + symbol;
  }
  return String(Number(value.toPrecision(6)));
}

// Compile once per card. Never use a rounded display value as the next input.
export function recipeScaler(ingredients) {
  const amounts = ingredients.map(({ quantity }) => {
    const original = formatIngredientQuantity(quantity);
    const match = original?.match(scalableAmount);
    if (!match) return null;
    const [, prefix, start, separator, end, unit] = match;
    const low = parseNumber(start);
    const high = end ? parseNumber(end) : low;
    if (![low, high].every(n => Number.isFinite(n * 5))) return null;
    return factor => {
      if (factor === 1) return original;
      const range = end ? separator + displayNumber(high * factor) : "";
      return prefix + displayNumber(low * factor) + range + unit;
    };
  });
  if (!amounts.length || amounts.includes(null)) return null;
  return factor => amounts.map(scale => scale(factor));
}
