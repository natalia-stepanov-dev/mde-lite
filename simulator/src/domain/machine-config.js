// Behaviour of the simulated machine. Chances are per second.
export const machineConfig = Object.freeze({
  spindleSpeedRpm: 8000,
  pRunToIdle: 0.002, // about every 8 min of work
  pIdleToRun: 0.05, // idle lasts about 20 s
  pRunToFault: 0.0005, // about every 33 min of work
  pFaultToIdle: 0.02, // repair takes about 50 s
  cycleSeconds: 30, // one part per 30 s of work
  wearPerSecond: 0.05, // percent, a new tool reaches 100 in about 33 min
  loadBase: 40, // percent with a new tool
  loadPerWear: 0.4, // percent of load per percent of wear
  loadNoise: 2, // percent, up or down
  pBreakage: 0.0002, // about every 83 min of work
  breakageSeconds: 3,
  breakageLoad: 95, // percent
  coolantStart: 22, // °C
  coolantDrift: 0.05, // °C per second, at most
  coolantMin: 18, // °C
  coolantMax: 30, // °C
  pCoolantFail: 0.001, // about every 17 min
  coolantFailMin: 10, // seconds
  coolantFailMax: 30, // seconds
});
