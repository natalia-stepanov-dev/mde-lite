module.exports = {
  uiHost: process.env.NODE_RED_HOST || "127.0.0.1",
  uiPort: 1880,
  lang: "en-US",
  functionGlobalContext: {
    checkSignal: require("./src/check-signal").checkSignal,
  },
  flowFile: "flows.json",
  credentialSecret: process.env.NODE_RED_CREDENTIAL_SECRET,
};
