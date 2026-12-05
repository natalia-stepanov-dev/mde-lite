import { DataType, StatusCodes } from "node-opcua";
import { MachineState } from "../domain/machine.js";

const VALUE_TYPES = {
  "State.Value": DataType.Int32,
  "Spindle.Speed": DataType.Double,
  "Spindle.Load": DataType.Double,
  "Coolant.Temperature": DataType.Double,
  "Tool.Wear": DataType.Double,
  "Parts.Count": DataType.UInt32,
};

export function buildMachineTree(namespace, objectsFolder, machineId) {
  const stateType = namespace.addEnumerationType({
    browseName: "MachineStateEnum",
    enumeration: Object.entries(MachineState).map(([name, value]) => ({
      displayName: name,
      value,
    })),
  });
  const machine = namespace.addObject({
    organizedBy: objectsFolder,
    browseName: machineId,
    nodeId: `s=${machineId}`,
  });
  const groups = new Map();
  const variables = new Map();
  for (const [path, valueType] of Object.entries(VALUE_TYPES)) {
    const [groupName, name] = path.split(".");
    if (!groups.has(groupName)) {
      const group = namespace.addObject({
        componentOf: machine,
        browseName: groupName,
        nodeId: `s=${machineId}.${groupName}`,
      });
      groups.set(groupName, group);
    }
    const variable = namespace.addVariable({
      componentOf: groups.get(groupName),
      browseName: name,
      nodeId: `s=${machineId}.${path}`,
      dataType: path === "State.Value" ? stateType : valueType,
      accessLevel: "CurrentRead",
      userAccessLevel: "CurrentRead",
    });
    variables.set(path, variable);
  }
  return variables;
}

export function publishSignals(variables, signals, sourceTimestamp) {
  for (const signal of signals) {
    const variable = variables.get(signal.path);
    if (!variable) throw new Error(`No OPC UA node for signal ${signal.path}`);
    if (signal.good) {
      const value = { dataType: VALUE_TYPES[signal.path], value: signal.value };
      variable.setValueFromSource(value, StatusCodes.Good, sourceTimestamp);
    } else {
      const empty = { dataType: DataType.Null, value: null };
      variable.setValueFromSource(empty, StatusCodes.BadSensorFailure, sourceTimestamp);
    }
  }
}
