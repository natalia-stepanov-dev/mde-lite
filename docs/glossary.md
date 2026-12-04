# Glossary

| Term                   | Meaning                                                                                                |
| ---------------------- | ------------------------------------------------------------------------------------------------------ |
| Machine, MC01          | The simulated CNC machine. MC01 is its name.                                                           |
| Machine state          | Running, Idle or Fault. Codes 0, 1, 2 do not change.                                                   |
| Step                   | One second of machine work.                                                                            |
| Chance                 | How likely an event is in one second: 0 means never, 1 means always.                                   |
| Seed                   | Start number for random numbers. The same seed gives the same numbers.                                 |
| Cycle                  | Time to make one part. After a full cycle in Running, the part count grows by 1.                       |
| Spindle speed          | Turns per minute. Not 0 only in Running.                                                               |
| Spindle load           | Percent. Grows with tool wear, with small random noise. 0 when not Running.                            |
| Tool wear              | Percent. Grows in Running. At 100 the tool is changed and wear goes back to 0.                         |
| Tool breakage          | A random event in Running: the load jumps for a few seconds, then the machine goes to Fault.           |
| Repair                 | The move from Fault to Idle. After a tool breakage, the tool is replaced here and wear goes back to 0. |
| Coolant                | Liquid that cools the tool and the part. Its temperature drifts slowly between limits.                 |
| Coolant sensor failure | For some seconds the sensor gives no value. The coolant temperature still changes.                     |
