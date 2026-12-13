import { strict as assert } from "node:assert";
import test from "node:test";
import { destination, isPhone } from "../src/index.ts";
test("A narrow desktop and large tablet keep the directory unlocked", () => {
  assert.equal(isPhone(false, 390, 720), false);
  assert.equal(isPhone(true, 768, 1024), false);
  assert.equal(isPhone(true, 844, 390), true);
  assert.equal(isPhone(true, 390, 844), true);
});
test("Labels use the actual host", () => {
  assert.equal(
    destination("https://www.linkedin.com/in/austinmcgaugh/").domain,
    "linkedin.com",
  );
  assert.equal(destination("/resume.pdf").domain, "austinmcgaugh.com");
  assert.equal(destination("mailto:contact@austinmcgaugh.com").mail, true);
  assert.throws(() => destination("data:text/plain,test"));
});
