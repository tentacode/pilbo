import {
  MAXIMUM_MESSAGE_LENGTH,
  sanitizeErrorMessage,
  sanitizeErrorStack,
} from "./sanitizeErrorText";

describe("sanitizeErrorMessage", () => {
  it("removes the params of a failed Drizzle insert and keeps the query", () => {
    const message =
      'Failed query: insert into "med" ("id", "name", "strength") values (?, ?, ?)\nparams: 4f2a,Doliprane,500 mg';

    expect(sanitizeErrorMessage(message)).toBe(
      'Failed query: insert into "med" ("id", "name", "strength") values (?, ?, ?)\nparams: …',
    );
  });

  it("removes the params of a failed Drizzle update", () => {
    const message =
      'Failed query: update "med" set "name" = ?, "strength" = ? where "med"."id" = ?\nparams: Doliprane,1 g,4f2a';

    expect(sanitizeErrorMessage(message)).toBe(
      'Failed query: update "med" set "name" = ?, "strength" = ? where "med"."id" = ?\nparams: …',
    );
  });

  it("removes the values written in the query", () => {
    expect(sanitizeErrorMessage("insert into med (name, strength) values (Doliprane, 500)")).toBe(
      "insert into med (name, strength) values (…, …)",
    );
    expect(sanitizeErrorMessage("update med set name = Doliprane where id = 1")).toBe(
      "update med set name = … where id = 1",
    );
  });

  it("removes the quoted strings that are not schema identifiers", () => {
    expect(sanitizeErrorMessage(`Unknown med 'Doliprane' in "Matin, avant le café"`)).toBe(
      `Unknown med '…' in "…"`,
    );
  });

  it("removes multiline params", () => {
    expect(sanitizeErrorMessage("Failed query: select 1\nparams: Prendre\navec de l'eau")).toBe(
      "Failed query: select 1\nparams: …",
    );
  });

  it("keeps a common JavaScript error unchanged", () => {
    const message = "TypeError: Cannot read property 'length' of undefined";

    expect(sanitizeErrorMessage("undefined is not a function")).toBe("undefined is not a function");
    expect(sanitizeErrorMessage(message)).toBe("TypeError: Cannot read property '…' of undefined");
  });

  it("truncates a long message", () => {
    const sanitizedMessage = sanitizeErrorMessage("a".repeat(MAXIMUM_MESSAGE_LENGTH + 50));

    expect(sanitizedMessage).toHaveLength(MAXIMUM_MESSAGE_LENGTH);
    expect(sanitizedMessage.endsWith("…")).toBe(true);
  });
});

describe("sanitizeErrorStack", () => {
  it("removes the params and keeps the stack frames", () => {
    const stack =
      "Error: Failed query: select 1\nparams: Doliprane\n    at query (index.bundle:1:200)\n    at save (index.bundle:1:300)";

    expect(sanitizeErrorStack(stack)).toBe(
      "Error: Failed query: select 1\nparams: …\n    at query (index.bundle:1:200)\n    at save (index.bundle:1:300)",
    );
  });
});
