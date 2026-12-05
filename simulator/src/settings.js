const REQUIRED = ["MACHINE_ID", "OPCUA_HOST", "OPCUA_HOSTNAME", "OPCUA_PORT"];

export function readSettings(env) {
  const missing = REQUIRED.filter((name) => !env[name]);
  if (missing.length > 0) {
    throw new Error(`Missing environment variables: ${missing.join(", ")}`);
  }
  const port = Number(env.OPCUA_PORT);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error(
      `OPCUA_PORT must be a whole number from 1 to 65535, got "${env.OPCUA_PORT}"`,
    );
  }
  return {
    machineId: env.MACHINE_ID,
    host: env.OPCUA_HOST,
    hostname: env.OPCUA_HOSTNAME,
    port: port,
    seed: env.SEED ? Number(env.SEED) : Math.floor(Math.random() * 2 ** 32),
  };
}
