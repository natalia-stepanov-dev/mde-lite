# mde-lite

MDE (Maschinendatenerfassung) means machine data acquisition.

## Parts

### Machine simulator (`simulator/`)

A model of one CNC machine, MC01. Each step is one second of work: the machine
changes its state, spindle speed and load, tool wear, coolant temperature and
part count. It gives data like a real machine, so no real machine is needed.

Check: `cd simulator && npm test`

### Edge (`edge/`)

Node-RED subscribes to the machine tags and checks each value before it goes on.
A value without source time is dropped with a warning in the log.

Check: `cd edge && npm test`

Stop: data comes back by itself after a Node-RED restart and after 15 min of laptop sleep.

## More

- Terms: [docs/glossary.md](docs/glossary.md)
- Node.js version: `.nvmrc`
