# Unfurl

A small stretching app that runs in a phone's browser and can be added to the home screen. Everything in it, including the name, drawings and wording, is original.

- 233 stretches, mobility moves and strength holds, each with a drawing, steps, where you feel it and an easier version
- 77 routines, by body part, time of day, everyday life and sport, plus six plans over several sessions
- A timer for holds and a rep counter for moves, with pause, restart, extra time, swap and spoken cues
- Mark any movement as "can't do" or "don't like" and choose what replaces it, or build your own routine
- Days in a row, a weekly goal, a four-week rhythm score, a calendar and a balance chart by body area
- Sessions built to order from a time and body areas, using fixed rules
- Monthly flexibility checks, a note of how each session felt, milestones and optional background sound
- Asks what equipment you have, and swaps anything that needs something else
- Works offline, with no account. What you record stays on your phone unless you turn on backup or reminders

## What goes online

- **Backup, if turned on:** one locked copy. The phone locks it with your code, and the code is never sent, so the server can't read it.
- **Reminders, if turned on:** the phone's notification address, the reminder time, days and time zone, the date you last stretched, and the name of your next routine if you follow a plan.

Turning either one off deletes what was stored.

## Where things are

| File | What it holds |
| --- | --- |
| `site/data.js` | The stretches, their instructions, the routines and the plans. Change words and times here. |
| `site/figures.js` | The drawings, made from joint positions |
| `site/app.js` | How the app behaves |
| `site/extras.js` | Built sessions, checks, feelings, milestones, sound, reminders and backup |
| `netlify/functions/` | The small online service for reminders and backup |
| `site/style.css` | Colours and layout |

Netlify publishes the `site` folder as it is and installs two libraries for the functions. Reminders need a `VAPID_PRIVATE_KEY` setting in Netlify, which is never kept here.

The font is Gabarito, used under the SIL Open Font License (`site/font-LICENSE.txt`).
