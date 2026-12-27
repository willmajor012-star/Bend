# Unfurl

A small stretching app that runs in a phone's browser and can be added to the home screen. Everything in it, including the name, drawings and wording, is original.

- Guided routines of about 2, 5, 10 and 20 minutes, with a timer, chimes and optional spoken instructions
- A first set of stretches that is gentle on hips and toes
- Swap or leave out any stretch, or build your own routine
- Weekly goal, days in a row and a calendar
- Works offline. There is no account, and what you record stays on your phone

## Where things are

| File | What it holds |
| --- | --- |
| `site/data.js` | The stretches, their instructions, and the routines. Change words and times here. |
| `site/figures.js` | The drawings, made from joint positions |
| `site/app.js` | How the app behaves |
| `site/style.css` | Colours and layout |
| `later-stretches.js` | Stretches that are written and drawn but not in the app yet |

There is nothing to build. Netlify publishes the `site` folder as it is.

The font is Gabarito, used under the SIL Open Font License (`site/font-LICENSE.txt`).
