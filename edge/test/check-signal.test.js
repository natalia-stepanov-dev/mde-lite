const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const { checkSignal } = require("../src/check-signal");

describe("checkSignal", () => {
  it("passes a Good value with status and source time", () => {
    const msg = {
      topic: "ns=1;s=MC01.Spindle.Speed",
      payload: 1200,
      statusCode: { value: 0, name: "Good" },
      sourceTimestamp: new Date("2026-12-08T09:00:00.000Z"),
    };

    const result = checkSignal(msg);

    assert.deepEqual(result, {
      payload: {
        Value: 1200,
        Status: { Code: 0, Symbol: "Good" },
        SourceTimestamp: "2026-12-08T09:00:00.000Z",
      },
    });
  });

  it("drops Value when the status is not Good", () => {
    const msg = {
      topic: "ns=1;s=MC01.Coolant.Temperature",
      payload: 21.5,
      statusCode: { value: 2156658688, name: "BadSensorFailure" },
      sourceTimestamp: new Date("2026-12-08T09:00:00.000Z"),
    };

    const result = checkSignal(msg);

    assert.deepEqual(result, {
      payload: {
        Status: { Code: 2156658688, Symbol: "BadSensorFailure" },
        SourceTimestamp: "2026-12-08T09:00:00.000Z",
      },
    });
  });

  it("treats a Good code with extra bits as Good", () => {
    const msg = {
      topic: "ns=1;s=MC01.Spindle.Speed",
      payload: 1200,
      statusCode: { value: 9830400, name: "GoodLocalOverride" },
      sourceTimestamp: new Date("2026-12-08T09:00:00.000Z"),
    };

    const result = checkSignal(msg);

    assert.deepEqual(result, {
      payload: {
        Value: 1200,
        Status: { Code: 9830400, Symbol: "GoodLocalOverride" },
        SourceTimestamp: "2026-12-08T09:00:00.000Z",
      },
    });
  });

  it("drops Value when the status is Uncertain", () => {
    const msg = {
      topic: "ns=1;s=MC01.Spindle.Load",
      payload: 42,
      statusCode: { value: 1083179008, name: "UncertainLastUsableValue" },
      sourceTimestamp: new Date("2026-12-08T09:00:00.000Z"),
    };

    const result = checkSignal(msg);

    assert.deepEqual(result, {
      payload: {
        Status: { Code: 1083179008, Symbol: "UncertainLastUsableValue" },
        SourceTimestamp: "2026-12-08T09:00:00.000Z",
      },
    });
  });

  it("skips the subscriptionId service message", () => {
    const msg = { topic: "subscriptionId", payload: 1 };

    const result = checkSignal(msg);

    assert.equal(result, null);
  });

  it("blocks a value without source time and warns", () => {
    const msg = {
      topic: "ns=1;s=MC01.Spindle.Speed",
      payload: 1200,
      statusCode: { value: 0, name: "Good" },
    };

    const result = checkSignal(msg);

    assert.equal(result.payload, undefined);
    assert.match(result.warning, /MC01\.Spindle\.Speed/);
    assert.match(result.warning, /source time/);
  });

  it("blocks a value with plugin time as a number and warns", () => {
    const msg = {
      topic: "ns=1;s=MC01.Spindle.Speed",
      payload: 1200,
      statusCode: { value: 0, name: "Good" },
      sourceTimestamp: Date.parse("2026-12-08T09:00:00.000Z"),
    };

    const result = checkSignal(msg);

    assert.equal(result.payload, undefined);
    assert.match(result.warning, /MC01\.Spindle\.Speed/);
    assert.match(result.warning, /source time/);
  });

  it("blocks an invalid date and warns", () => {
    const msg = {
      topic: "ns=1;s=MC01.Spindle.Speed",
      payload: 1200,
      statusCode: { value: 0, name: "Good" },
      sourceTimestamp: new Date("not a date"),
    };

    const result = checkSignal(msg);

    assert.equal(result.payload, undefined);
    assert.match(result.warning, /MC01\.Spindle\.Speed/);
    assert.match(result.warning, /source time/);
  });

  it("blocks the OPC UA zero time 1601 and warns", () => {
    const msg = {
      topic: "ns=1;s=MC01.Spindle.Speed",
      payload: 1200,
      statusCode: { value: 0, name: "Good" },
      sourceTimestamp: new Date("1601-01-01T00:00:00.000Z"),
    };

    const result = checkSignal(msg);

    assert.equal(result.payload, undefined);
    assert.match(result.warning, /MC01\.Spindle\.Speed/);
    assert.match(result.warning, /source time/);
  });

  it("blocks a value without status and warns", () => {
    const msg = {
      topic: "ns=1;s=MC01.Spindle.Speed",
      payload: 1200,
      sourceTimestamp: new Date("2026-12-08T09:00:00.000Z"),
    };

    const result = checkSignal(msg);

    assert.equal(result.payload, undefined);
    assert.match(result.warning, /MC01\.Spindle\.Speed/);
    assert.match(result.warning, /status/);
  });
});
