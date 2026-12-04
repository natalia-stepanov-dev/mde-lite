export const MachineState = Object.freeze({ Running: 0, Idle: 1, Fault: 2 });

export function createMachine(config) {
  return {
    state: MachineState.Idle,
    spindleSpeed: 0,
    spindleLoad: 0,
    partsCount: 0,
    cycleElapsed: 0,
    toolWear: 0,
    toolBroken: false,
    breakageLeft: 0,
    coolantTemperature: config.coolantStart,
    coolantFailLeft: 0,
  };
}

function nextState(state, config, random) {
  if (state === MachineState.Running) {
    if (random() < config.pRunToFault) return MachineState.Fault;
    if (random() < config.pRunToIdle) return MachineState.Idle;
  } else if (state === MachineState.Idle) {
    if (random() < config.pIdleToRun) return MachineState.Running;
  } else if (random() < config.pFaultToIdle) {
    return MachineState.Idle;
  }
  return state;
}

export function step(machine, config, random) {
  let {
    partsCount,
    cycleElapsed,
    toolWear,
    breakageLeft,
    toolBroken,
    coolantTemperature,
    coolantFailLeft,
  } = machine;
  let state;
  if (breakageLeft > 0) {
    breakageLeft -= 1;
    state = breakageLeft > 0 ? MachineState.Running : MachineState.Fault;
    if (state === MachineState.Fault) toolBroken = true;
  } else {
    state = nextState(machine.state, config, random);
    if (toolBroken && state === MachineState.Idle) {
      toolWear = 0;
      toolBroken = false;
    }
    if (state === MachineState.Running && random() < config.pBreakage) {
      breakageLeft = config.breakageSeconds;
    }
  }
  if (state === MachineState.Running) {
    toolWear += config.wearPerSecond;
    if (toolWear >= 100) toolWear = 0;
    cycleElapsed += 1;
    if (cycleElapsed >= config.cycleSeconds) {
      partsCount += 1;
      cycleElapsed = 0;
    }
  }
  const drift = (random() * 2 - 1) * config.coolantDrift;
  coolantTemperature = Math.min(
    config.coolantMax,
    Math.max(config.coolantMin, coolantTemperature + drift),
  );
  if (coolantFailLeft > 0) {
    coolantFailLeft -= 1;
  } else if (random() < config.pCoolantFail) {
    const span = config.coolantFailMax - config.coolantFailMin + 1;
    coolantFailLeft = config.coolantFailMin + Math.floor(random() * span);
  }
  let spindleLoad = 0;
  if (state === MachineState.Running) {
    const noise = (random() * 2 - 1) * config.loadNoise;
    spindleLoad = config.loadBase + config.loadPerWear * toolWear + noise;
    if (breakageLeft > 0) spindleLoad = config.breakageLoad;
  }
  return {
    ...machine,
    state,
    partsCount,
    cycleElapsed,
    toolWear,
    breakageLeft,
    toolBroken,
    coolantTemperature,
    coolantFailLeft,
    spindleLoad,
    spindleSpeed: state === MachineState.Running ? config.spindleSpeedRpm : 0,
  };
}
