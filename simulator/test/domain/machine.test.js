import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { MachineState, createMachine, step } from "../../src/domain/machine.js";
import { createRandom } from "../../src/shared/random.js";
import { machineConfig } from "../../src/domain/machine-config.js";

const { Running, Idle, Fault } = MachineState;

const config = {
  spindleSpeedRpm: 8000,
  pRunToIdle: 0,
  pIdleToRun: 0,
  pRunToFault: 0,
  pFaultToIdle: 0,
  pBreakage: 0,
  pCoolantFail: 0,
};

describe("Machine", () => {
  test("new machine starts in Idle with zero counters", () => {
    const machine = createMachine({ ...config, coolantStart: 22 });
    assert.deepEqual(machine, {
      state: Idle,
      spindleSpeed: 0,
      spindleLoad: 0,
      partsCount: 0,
      cycleElapsed: 0,
      toolWear: 0,
      toolBroken: false,
      breakageLeft: 0,
      coolantTemperature: 22,
      coolantFailLeft: 0,
    });
  });

  test("machine runs with the real config without NaN", () => {
    const random = createRandom(9);
    let machine = createMachine(machineConfig);
    for (let second = 1; second <= 10000; second++) {
      machine = step(machine, machineConfig, random);
      for (const [field, value] of Object.entries(machine)) {
        assert.ok(!Number.isNaN(value), `${field} is NaN at second ${second}`);
      }
    }
  });
});

describe("State", () => {
  test("machine states have fixed codes", () => {
    assert.deepEqual(MachineState, { Running: 0, Idle: 1, Fault: 2 });
    assert.ok(Object.isFrozen(MachineState));
  });

  test("state stays the same when all chances are 0", () => {
    for (const state of [Running, Idle, Fault]) {
      const next = step({ state }, config, createRandom(1));
      assert.equal(next.state, state);
    }
  });

  test("state changes when its chance is 1", () => {
    const cases = [
      [Running, { pRunToIdle: 1 }, Idle],
      [Running, { pRunToFault: 1 }, Fault],
      [Idle, { pIdleToRun: 1 }, Running],
      [Fault, { pFaultToIdle: 1 }, Idle],
    ];
    for (const [from, chances, to] of cases) {
      const next = step(
        { state: from },
        { ...config, ...chances },
        createRandom(1),
      );
      assert.equal(next.state, to);
    }
  });

  test("Fault wins when Fault and Idle happen in the same second", () => {
    const chances = { ...config, pRunToFault: 1, pRunToIdle: 1 };
    const next = step({ state: Running }, chances, createRandom(1));
    assert.equal(next.state, Fault);
  });
});

describe("Spindle", () => {
  test("spindle runs at set speed in Running", () => {
    const next = step({ state: Running }, config, createRandom(1));
    assert.equal(next.spindleSpeed, 8000);
  });

  test("spindle stops when not Running", () => {
    for (const state of [Idle, Fault]) {
      const next = step({ state, spindleSpeed: 8000 }, config, createRandom(1));
      assert.equal(next.spindleSpeed, 0);
    }
  });

  test("spindle stops in the same second the machine stops", () => {
    const chances = { ...config, pRunToIdle: 1 };
    const next = step(
      { state: Running, spindleSpeed: 8000 },
      chances,
      createRandom(1),
    );
    assert.equal(next.spindleSpeed, 0);
  });

  test("spindle load is base plus share of tool wear", () => {
    const exact = {
      ...config,
      loadBase: 40,
      loadPerWear: 0.4,
      loadNoise: 0,
      wearPerSecond: 0,
    };
    const machine = {
      state: Running,
      partsCount: 0,
      cycleElapsed: 0,
      toolWear: 50,
    };
    const next = step(machine, exact, createRandom(1));
    assert.equal(next.spindleLoad, 60);
  });

  test("load noise stays within limit in both directions", () => {
    const noisy = {
      ...config,
      loadBase: 40,
      loadPerWear: 0,
      loadNoise: 2,
      wearPerSecond: 0,
    };
    const random = createRandom(5);
    let machine = {
      state: Running,
      partsCount: 0,
      cycleElapsed: 0,
      toolWear: 0,
    };
    const loads = [];
    for (let second = 1; second <= 1000; second++) {
      machine = step(machine, noisy, random);
      loads.push(machine.spindleLoad);
    }
    assert.ok(loads.every((load) => load >= 38 && load <= 42));
    assert.ok(loads.some((load) => load < 40));
    assert.ok(loads.some((load) => load > 40));
  });

  test("spindle load is 0 when not Running", () => {
    const exact = {
      ...config,
      loadBase: 40,
      loadPerWear: 0.4,
      loadNoise: 0,
      wearPerSecond: 0,
    };
    for (const state of [Idle, Fault]) {
      const machine = {
        state,
        partsCount: 0,
        cycleElapsed: 0,
        toolWear: 50,
        spindleLoad: 60,
      };
      const next = step(machine, exact, createRandom(1));
      assert.equal(next.spindleLoad, 0);
    }
  });
});

describe("Parts", () => {
  test("part count grows by 1 after each full cycle", () => {
    const short = { ...config, cycleSeconds: 3 };
    let machine = { state: Running, partsCount: 0, cycleElapsed: 0 };
    const counts = [];
    for (let second = 1; second <= 6; second++) {
      machine = step(machine, short, createRandom(1));
      counts.push(machine.partsCount);
    }
    assert.deepEqual(counts, [0, 0, 1, 1, 1, 2]);
  });
});

describe("Tool", () => {
  test("tool wear grows in Running and resets at 100", () => {
    const fast = { ...config, wearPerSecond: 40 };
    let machine = {
      state: Running,
      partsCount: 0,
      cycleElapsed: 0,
      toolWear: 0,
    };
    const wear = [];
    for (let second = 1; second <= 4; second++) {
      machine = step(machine, fast, createRandom(1));
      wear.push(machine.toolWear);
    }
    assert.deepEqual(wear, [40, 80, 0, 40]);
  });

  test("tool breakage gives load spike, then Fault", () => {
    const breaks = {
      ...config,
      pBreakage: 1,
      breakageSeconds: 3,
      breakageLoad: 95,
      loadBase: 40,
      loadPerWear: 0,
      loadNoise: 0,
      wearPerSecond: 0,
    };
    let machine = {
      state: Running,
      partsCount: 0,
      cycleElapsed: 0,
      toolWear: 0,
      breakageLeft: 0,
    };
    const seen = [];
    for (let second = 1; second <= 4; second++) {
      machine = step(machine, breaks, createRandom(1));
      seen.push([machine.state, machine.spindleLoad]);
    }
    assert.deepEqual(seen, [
      [Running, 95],
      [Running, 95],
      [Running, 95],
      [Fault, 0],
    ]);
  });

  test("broken tool is replaced after repair: wear becomes 0", () => {
    const breaks = {
      ...config,
      pBreakage: 1,
      breakageSeconds: 3,
      breakageLoad: 95,
      wearPerSecond: 0,
      pFaultToIdle: 1,
    };
    let machine = {
      state: Running,
      partsCount: 0,
      cycleElapsed: 0,
      toolWear: 70,
      breakageLeft: 0,
    };
    const seen = [];
    for (let second = 1; second <= 5; second++) {
      machine = step(machine, breaks, createRandom(1));
      seen.push([machine.state, machine.toolWear]);
    }
    assert.deepEqual(seen, [
      [Running, 70],
      [Running, 70],
      [Running, 70],
      [Fault, 70],
      [Idle, 0],
    ]);
  });

  test("repair after ordinary Fault keeps tool wear", () => {
    const repair = { ...config, pFaultToIdle: 1 };
    const machine = {
      state: Fault,
      partsCount: 0,
      cycleElapsed: 0,
      toolWear: 70,
      breakageLeft: 0,
    };
    const next = step(machine, repair, createRandom(1));
    assert.equal(next.state, Idle);
    assert.equal(next.toolWear, 70);
  });
});

describe("Coolant", () => {
  test("coolant temperature drifts slowly in both directions", () => {
    const slow = {
      ...config,
      coolantDrift: 0.05,
      coolantMin: 18,
      coolantMax: 30,
    };
    const random = createRandom(3);
    let machine = {
      state: Idle,
      partsCount: 0,
      cycleElapsed: 0,
      toolWear: 0,
      breakageLeft: 0,
      coolantTemperature: 22,
    };
    const temps = [22];
    for (let second = 1; second <= 1000; second++) {
      machine = step(machine, slow, random);
      temps.push(machine.coolantTemperature);
    }
    for (let i = 1; i < temps.length; i++) {
      assert.ok(Math.abs(temps[i] - temps[i - 1]) <= 0.05);
    }
    assert.ok(temps.some((t) => t > 22));
    assert.ok(temps.some((t) => t < 22));
  });

  test("coolant temperature stays within limits", () => {
    const wild = { ...config, coolantDrift: 5, coolantMin: 18, coolantMax: 30 };
    const random = createRandom(4);
    let machine = {
      state: Idle,
      partsCount: 0,
      cycleElapsed: 0,
      toolWear: 0,
      breakageLeft: 0,
      coolantTemperature: 22,
    };
    const temps = [];
    for (let second = 1; second <= 1000; second++) {
      machine = step(machine, wild, random);
      temps.push(machine.coolantTemperature);
    }
    assert.ok(temps.every((t) => t >= 18 && t <= 30));
    assert.ok(temps.includes(18));
    assert.ok(temps.includes(30));
  });

  test("coolant sensor fails for a set time, then works again", () => {
    const fails = {
      ...config,
      pCoolantFail: 1,
      coolantFailMin: 3,
      coolantFailMax: 3,
    };
    let machine = {
      state: Idle,
      partsCount: 0,
      cycleElapsed: 0,
      toolWear: 0,
      breakageLeft: 0,
      coolantTemperature: 22,
      coolantFailLeft: 0,
    };
    const failed = [];
    for (let second = 1; second <= 4; second++) {
      machine = step(machine, fails, createRandom(1));
      failed.push(machine.coolantFailLeft > 0);
    }
    assert.deepEqual(failed, [true, true, true, false]);
  });

  test("coolant sensor failure lasts from min to max seconds", () => {
    const fails = {
      ...config,
      pCoolantFail: 1,
      coolantFailMin: 10,
      coolantFailMax: 30,
    };
    const random = createRandom(6);
    const durations = [];
    for (let run = 1; run <= 1000; run++) {
      const machine = {
        state: Idle,
        partsCount: 0,
        cycleElapsed: 0,
        toolWear: 0,
        breakageLeft: 0,
        coolantTemperature: 22,
        coolantFailLeft: 0,
      };
      durations.push(step(machine, fails, random).coolantFailLeft);
    }
    assert.ok(
      durations.every((d) => Number.isInteger(d) && d >= 10 && d <= 30),
    );
    assert.ok(durations.includes(10));
    assert.ok(durations.includes(30));
  });
});
