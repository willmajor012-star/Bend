# Unfurl

A small stretching app that runs in a phone's browser and can be added to the home screen. Everything in it, including the name, drawings and wording, is original.

- 92 stretches, mobility moves and strength holds, each with a drawing, steps, where you feel it and an easier version
- 48 routines, by body part, time of day, everyday life and sport, plus four plans over several sessions
- A timer for holds and a rep counter for moves, with pause, restart, extra time, swap and spoken cues
- Mark any movement as "can't do" or "don't like" and choose what replaces it, or build your own routine
- Days in a row, a weekly goal, a four-week rhythm score, a calendar and a balance chart by body area
- Works offline. There is no account, and what you record stays on your phone

## Where things are

| File | What it holds |
| --- | --- |
| `site/data.js` | The stretches, their instructions, the routines and the plans. Change words and times here. |
| `site/figures.js` | The drawings, made from joint positions |
| `site/app.js` | How the app behaves |
| `site/style.css` | Colours and layout |

There is nothing to build. Netlify publishes the `site` folder as it is.

The font is Gabarito, used under the SIL Open Font License (`site/font-LICENSE.txt`).
