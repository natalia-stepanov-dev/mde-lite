# mde-lite

MDE (Maschinendatenerfassung) means machine data acquisition.

## Parts

### Machine simulator (`simulator/`)

A model of one CNC machine, MC01. Each step is one second of work: the machine
changes its state, spindle speed and load, tool wear, coolant temperature and
part count. It gives data like a real machine, so no real machine is needed.

Check: `cd simulator && npm test`

## More

- Terms: [docs/glossary.md](docs/glossary.md)
- Node.js version: `.nvmrc`
