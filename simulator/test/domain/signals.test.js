import { test } from "node:test";
import assert from "node:assert/strict";
import { readSignals } from "../../src/domain/signals.js";
import { MachineState } from "../../src/domain/machine.js";

const machine = {
  state: MachineState.Running,
  spindleSpeed: 8000,
  spindleLoad: 52.5,
  partsCount: 7,
  cycleElapsed: 12,
  toolWear: 31.25,
  toolBroken: false,
  breakageLeft: 0,
  coolantTemperature: 22.4,
  coolantFailLeft: 0,
};

test("signals carry machine values in fixed order", () => {
  assert.deepEqual(readSignals(machine), [
    { path: "State.Value", value: 0, good: true },
    { path: "Spindle.Speed", value: 8000, good: true },
    { path: "Spindle.Load", value: 52.5, good: true },
    { path: "Coolant.Temperature", value: 22.4, good: true },
    { path: "Tool.Wear", value: 31.25, good: true },
    { path: "Parts.Count", value: 7, good: true },
  ]);
});

test("failed coolant sensor gives no value and bad quality", () => {
  const signals = readSignals({ ...machine, coolantFailLeft: 5 });
  const coolant = signals.find(
    (signal) => signal.path === "Coolant.Temperature",
  );
  assert.deepEqual(coolant, {
    path: "Coolant.Temperature",
    value: null,
    good: false,
  });
  const others = signals.filter((signal) => signal !== coolant);
  assert.ok(others.every((signal) => signal.good));
});
