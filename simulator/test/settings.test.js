import { test } from "node:test";
import assert from "node:assert/strict";
import { readSettings } from "../src/settings.js";

const env = {
  MACHINE_ID: "MC01",
  OPCUA_HOST: "127.0.0.1",
  OPCUA_HOSTNAME: "localhost",
  OPCUA_PORT: "4840",
  SEED: "42",
};

test("settings come from environment variables", () => {
  assert.deepEqual(readSettings(env), {
    machineId: "MC01",
    host: "127.0.0.1",
    hostname: "localhost",
    port: 4840,
    seed: 42,
  });
});

test("missing variable stops the start and is named", () => {
  for (const name of [
    "MACHINE_ID",
    "OPCUA_HOST",
    "OPCUA_HOSTNAME",
    "OPCUA_PORT",
  ]) {
    const partial = { ...env };
    delete partial[name];
    assert.throws(() => readSettings(partial), new RegExp(name));
  }
});

test("port must be a whole number from 1 to 65535", () => {
  for (const port of ["abc", "0", "65536", "48.5"]) {
    assert.throws(
      () => readSettings({ ...env, OPCUA_PORT: port }),
      /OPCUA_PORT/,
    );
  }
});

test("seed is a random whole number when not set", () => {
  const { SEED, ...noSeed } = env;
  const { seed } = readSettings(noSeed);
  assert.ok(Number.isInteger(seed) && seed >= 0 && seed < 2 ** 32);
});
