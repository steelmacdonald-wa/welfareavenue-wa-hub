# wave442 and wave443: a faster start (19/12/26). LIVE
Live md5 51cdb193bc16c76ca29421094c0b56a3 (before: 586f96edb024fe96af34affc6e9e60fe).
- wave126 and wave300 moved the same Board menu link back and forth for ever, on every page. wave300 now owns the order.
- Meetings: the list loads without the text (16 MB); a meeting's text loads when it opens.
- Dates use one kept formatter per style; tasks are looked up by id; the task-row passes run once per draw.
- dept_tasks and task_assignees load in pages of 1,000 (the database caps an answer at 1,000; 96 tasks were missing).
- wave443 read-ahead (WA_AHEAD): what the last start asked for is requested at once at sign-in; used once, only under the loading screen.
Measured on the copy (live-sized data, 4x slower processor, 150 ms network, read-ahead not simulated): 22.6 s before, 13 s after; 15 fps before, 55 after.
A hidden browser pane slows timers and frames: do not time the Hub there.
