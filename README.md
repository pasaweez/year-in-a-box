# Year in a Box

Write your goals for the year on a bingo card, tick them off, and see the card on your iPhone lock screen.

It needs no account. You open your card with a private link and a PIN of 4 to 6 digits.

**[Open Year in a Box](https://year-in-a-box.helix-code-labs.com)**

> [!NOTE]
> **Beta.** The site works, but its design is not final and can still change a lot.

<p align="center">
  <a href="https://year-in-a-box.helix-code-labs.com"><img src="docs/showcase/phone.gif" width="300" alt="On an iPhone: goals for the year are on the lock screen on 1 January. On 10 January the user opens the app, ticks Cook a new dish, and taps Update. The lock screen now has a red circle on that goal. The dates run through the year and more goals get a circle, until 22 of 25 are done on 31 December."></a>
</p>

The goals and dates are samples. The clip leaves out the shortcut, which runs after you tap "Update". You add it to your iPhone once.

## Make your card

- **Write a goal.** Tap a square. The card moves close, and you type on the square itself, in Thai or English. All goals get the same text size.
- **Tick a goal.** Tap "Done". There are eight marks, such as a circle, a stamp, a check, and a heart.
- **Change the look.** Pick one of eight color themes or your own colors, one of seven fonts, and 3 x 3, 4 x 4, or 5 x 5 squares.
- **Check the lock screen.** The preview has 35 iPhone screens, from iPhone 11 to iPhone 18 Pro Max, with the clock and the buttons.
- **Save the picture.** Share it to Photos, or download it for an iPhone, an iPad, an Android phone, or a computer.

This is the preview of the lock screen, on a computer.

<img src="docs/showcase/card.png" alt="A blue card with 25 goals on an iPhone lock screen, under the clock. Eight goals have a red circle. On the right are color themes, four custom colors, and a slider for round corners.">

## Update your lock screen

An iPhone [shortcut](https://support.apple.com/guide/shortcuts/welcome/ios) gets the newest picture and sets it as your wallpaper. The Lock Screen gets the card. The Home Screen gets a soft picture in the same colors, with no words.

1. Open your card on the iPhone and tap "Update". The first time, the page shows how to add the shortcut.
2. After that, tap "Update" when you change the card. You can also tap the shortcut itself.

Safari cannot tell a website if a shortcut is on the iPhone. So the server counts how many times the shortcut gets the picture. If you tap "Update" and nothing gets it, the page shows the setup steps again.

The update of the Lock Screen works on my iPhone 14 Pro. **I have not tried the soft Home Screen picture on an iPhone yet.**

## Who can see my goals?

- The server keeps your goals as normal text, so the person who runs the server can read them.
- To open a card on a new device, a person needs its link and its PIN. After five wrong tries, nobody can use the PIN for 15 minutes. One address can enter a PIN 60 times in one hour.
- The shortcut uses a second link that shows only the picture. Anyone with that link can see the picture without the PIN.
- "Delete card" removes the goals and the pictures from the server.
- Backups keep a deleted card for about 7 months. The [privacy page](https://year-in-a-box.helix-code-labs.com/privacy) says what the site keeps and where.

## Known problems

- If you lose the link of your card, you cannot find the card again. Keep the link.
- The shortcut keeps one link. With two cards on one iPhone, it shows the last card that you updated.
- The page cannot know your exact iPhone model. It picks one with the same screen size, and you can change it.

## Run it

You need [Node.js](https://nodejs.org) 24 or newer. There is nothing to install.

```sh
git clone https://github.com/pasaweez/year-in-a-box.git
cd year-in-a-box
npm start
```

Then open http://127.0.0.1:4327. Your cards are in `data/`.

| Setting | What it does |
|---|---|
| `HOST` | The addresses to listen on, with a comma between them. The default is `127.0.0.1`, which only your computer can open. |
| `PORT` | The default is `4327`. |
| `DATA_DIR` | The folder for the cards. The default is `data/`. |

### Put it on the internet

The [image](https://github.com/pasaweez/year-in-a-box/pkgs/container/year-in-a-box) listens on port 8080 and keeps the cards in `/data`. Put it behind a proxy that speaks https and sets `X-Forwarded-Proto`. The server then marks its cookies `Secure`, and sends http to https.

| Setting | What it does |
|---|---|
| `IP_HEADER` | The header where your proxy puts the address of the visitor, such as `cf-connecting-ip` for Cloudflare. Without it, all visitors behind the proxy share one limit. Name only a header that your proxy always sets. |
| `NEW_CARDS_PER_HOUR` | New cards for each address in one hour. The default is `20`. |
| `MAX_GB` | The size of the database where the server takes no more pictures. New cards stop at half of it. The default is `20`. |

`node scripts/backup.mjs <file>` copies the cards to one file while the server runs.

### Change the shortcut

`web/year-in-a-box.shortcut` is a signed file, so you cannot edit it. Change `scripts/make_shortcut.py`, then make and sign it again on a Mac:

```sh
python3 scripts/make_shortcut.py /tmp/year-in-a-box.shortcut
shortcuts sign --mode anyone -i /tmp/year-in-a-box.shortcut -o web/year-in-a-box.shortcut
```

`npm test` checks the PIN, the lock after wrong tries, two devices on one card, the picture links, delete, the limit on new cards, and the backup.

## Files

| Path | What is there |
|---|---|
| `web/` | The page. `draw.js` draws the picture, and `app.js` has the tools and saves the card. |
| `server.mjs` | The server. It uses only Node.js and its SQLite. |
| `scripts/` | Make the shortcut and the icon file, and copy the database. |
| `docs/concept.md` | The problem, the parts, and why it works this way. |
| `docs/showcase/record.mjs` | Makes the picture and the clip on this page. |

## License

[MIT](LICENSE). The icons are from [Lucide](https://lucide.dev/license) (ISC). The fonts come from [Google Fonts](https://fonts.google.com) ([OFL](web/fonts/OFL.txt)). The iPhone screen sizes come from [ios-resolution.com](https://www.ios-resolution.com/).
