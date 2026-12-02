import { describe, expect, it } from "vitest";

import { checkFormToken, issueFormToken, MAX_TOKEN_AGE_MS, MIN_FILL_MS } from "./formToken";

const SECRET = "test-secret";
const T0 = 1_780_000_000_000;

describe("formToken", () => {
  it("власний токен через 2 с і пізніше — ok", () => {
    const token = issueFormToken(SECRET, T0);
    expect(checkFormToken(token, SECRET, T0 + MIN_FILL_MS)).toBe("ok");
    expect(checkFormToken(token, SECRET, T0 + 3_600_000)).toBe("ok");
  });

  it("токен старший за добу — expired", () => {
    const token = issueFormToken(SECRET, T0);
    expect(checkFormToken(token, SECRET, T0 + MAX_TOKEN_AGE_MS)).toBe("ok");
    expect(checkFormToken(token, SECRET, T0 + MAX_TOKEN_AGE_MS + 1)).toBe("expired");
  });

  it("відправка швидше за 2 с — too_fast", () => {
    expect(checkFormToken(issueFormToken(SECRET, T0), SECRET, T0 + 500)).toBe("too_fast");
  });

  it("підроблений час, чужий секрет, сміття — bad_token", () => {
    const [, signature] = issueFormToken(SECRET, T0).split(".");
    expect(checkFormToken(`${T0 - 60_000}.${signature}`, SECRET, T0 + 5000)).toBe("bad_token");
    expect(checkFormToken(issueFormToken("other", T0), SECRET, T0 + 5000)).toBe("bad_token");
    expect(checkFormToken("", SECRET, T0)).toBe("bad_token");
    expect(checkFormToken("abc.def", SECRET, T0)).toBe("bad_token");
  });
});
