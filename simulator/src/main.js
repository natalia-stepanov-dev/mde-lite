import { OPCUAServer } from "node-opcua";
import { createMachine, step } from "./domain/machine.js";
import { machineConfig } from "./domain/machine-config.js";
import { readSignals } from "./domain/signals.js";
import { createRandom } from "./shared/random.js";
import {
  buildMachineTree,
  publishSignals,
} from "./infrastructure/opcua-server.js";
import { readSettings } from "./settings.js";

const settings = readSettings(process.env);
const random = createRandom(settings.seed);

const server = new OPCUAServer({
  port: settings.port,
  host: settings.host,
  hostname: settings.hostname,
});
await server.initialize();
const addressSpace = server.engine.addressSpace;
const variables = buildMachineTree(
  addressSpace.getOwnNamespace(),
  addressSpace.rootFolder.objects,
  settings.machineId,
);

let machine = createMachine(machineConfig);
publishSignals(variables, readSignals(machine), new Date());
setInterval(() => {
  machine = step(machine, machineConfig, random);
  publishSignals(variables, readSignals(machine), new Date());
}, 1000);

await server.start();
console.log(
  `${settings.machineId}: ${server.getEndpointUrl()}, seed ${settings.seed}`,
);
