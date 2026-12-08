// node-opcua turns an empty OPC UA time into this date
const OPC_UA_NO_TIME = Date.UTC(1601, 0, 1);

function checkSignal(msg) {
  if (msg.topic === "subscriptionId") {
    return null;
  }

  const time = msg.sourceTimestamp;
  if (
    !(time instanceof Date) ||
    Number.isNaN(time.getTime()) ||
    time.getTime() <= OPC_UA_NO_TIME
  ) {
    return { warning: `${msg.topic}: no source time` };
  }

  const status = msg.statusCode;
  if (status === undefined) {
    return { warning: `${msg.topic}: no status` };
  }

  const payload = {
    Status: { Code: status.value, Symbol: status.name },
    SourceTimestamp: time.toISOString(),
  };

  if (status.value >>> 30 === 0) {
    payload.Value = msg.payload;
  }

  return { payload };
}

module.exports = { checkSignal };
