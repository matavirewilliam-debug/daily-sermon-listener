# Daily Sermon Listener

A free, private web app for following a daily plan of William Branham's recorded sermons and Bible reading. Tick each day, save your place, and write your own notes. It installs on a phone or computer and works offline; listening and opening PDFs need the internet.

This is a personal project. It is not an official app and is not connected with or endorsed by Voice of God Recordings, who own the recordings and sermon texts. The app contains no recordings or sermon texts. It holds titles, dates, places and lengths, and links to the published sermons.

## Privacy

There are no accounts, cookies or tracking. Ticks and notes are stored only in the browser on each person's device. People should save a backup file from time to time.

## Put it online with GitHub Pages

1. In this repository, open **Settings**, then **Pages**.
2. Under **Build and deployment**, choose **Deploy from a branch**.
3. Choose the main branch and the **/ (root)** folder, then **Save**.
4. After a minute or two the page shows the app's address.

## Changing the app

There is no build step. After changing any file, also change `VERSION` at the top of `sw.js`, or people who already use the app will not get the change.

| File | What it holds |
| --- | --- |
| `index.html`, `style.css`, `app.js` | The app |
| `store.js` | Saving on the device, and backup files |
| `sw.js` | Offline use and updates |
| `sermons.json` | The sermons, in plan order; `d` is the plan day |
| `bible.json` | The two Bible reading plans |

The Jost typeface is included under the SIL Open Font License (`fonts/LICENSE.txt`).
