# mde-lite

MDE (Maschinendatenerfassung) means machine data acquisition.

## Run

Copy `.env.example` to `.env` and replace every `change-me`.
`openssl rand -hex 32` prints a good value.

```bash
cp .env.example .env
chmod 600 .env
docker compose up -d --build
```

- Node-RED: http://127.0.0.1:1880
- InfluxDB: http://127.0.0.1:8086, user `admin`, password `INFLUX_PASSWORD` from `.env`
- OPC UA: `opc.tcp://localhost:4840`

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

### Database (InfluxDB)

InfluxDB 2 stores time series. Nothing writes to it now.
On the first start it creates the user `admin`, the org `mde-lite` and the bucket `mde`.

Check: `docker compose exec influxdb influx bucket list --name mde`

## More

- Terms: [docs/glossary.md](docs/glossary.md)
- Node.js version: `.nvmrc`
