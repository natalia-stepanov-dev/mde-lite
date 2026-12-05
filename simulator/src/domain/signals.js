export function readSignals(machine) {
  const coolantOk = machine.coolantFailLeft === 0;
  return [
    { path: "State.Value", value: machine.state, good: true },
    { path: "Spindle.Speed", value: machine.spindleSpeed, good: true },
    { path: "Spindle.Load", value: machine.spindleLoad, good: true },
    {
      path: "Coolant.Temperature",
      value: coolantOk ? machine.coolantTemperature : null,
      good: coolantOk,
    },
    { path: "Tool.Wear", value: machine.toolWear, good: true },
    { path: "Parts.Count", value: machine.partsCount, good: true },
  ];
}
