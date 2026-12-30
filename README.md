# Year in a Box

Write your goals for the year on a bingo card, tick them off, and see the card on your iPhone lock screen.

It needs no account. You open your card with a private link and a PIN of 4 to 6 digits. The site is not online yet, but you can [run it on your own computer](#run-it).

<p align="center">
  <img src="docs/showcase/phone.gif" width="300" alt="On a phone: tap the goal Cook a new dish, tick it, go to the next square, type Bake bread, go back to the whole card, and try a yellow theme.">
</p>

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
- To open a card on a new device, a person needs its link and its PIN. After five wrong tries, nobody can use the PIN for 15 minutes.
- The shortcut uses a second link that shows only the picture. Anyone with that link can see the picture without the PIN.
- "Delete card" removes the goals and the pictures from the server.
- The page loads its fonts from Google Fonts, so Google sees your IP address.

## Known problems

- If you lose the link of your card, you cannot find the card again. Keep the link.
- The shortcut keeps one link. With two cards on one iPhone, it shows the last card that you updated.
- The page cannot know your exact iPhone model. It picks one with the same screen size, and you can change it.
- **Do not put this server on the open internet yet.** It does not limit new cards, and its cookies are not marked `Secure`.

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

"Get the shortcut" works after you make and sign the shortcut. This needs a Mac:

```sh
mkdir -p data
python3 scripts/make_shortcut.py /tmp/year-in-a-box.shortcut
shortcuts sign --mode anyone -i /tmp/year-in-a-box.shortcut -o data/year-in-a-box.shortcut
```

`npm test` checks the PIN, the lock after wrong tries, two devices on one card, the picture links, and delete.

## Files

| Path | What is there |
|---|---|
| `web/` | The page. `draw.js` draws the picture, and `app.js` has the tools and saves the card. |
| `server.mjs` | The server. It uses only Node.js and its SQLite. |
| `scripts/` | Make the shortcut and the icon file. |
| `docs/concept.md` | The problem, the parts, and why it works this way. |
| `docs/showcase/record.mjs` | Makes the picture and the clip on this page. |

## License

[MIT](LICENSE). The icons are from [Lucide](https://lucide.dev/license) (ISC). The fonts come from [Google Fonts](https://fonts.google.com) and are not in this repo. The iPhone screen sizes come from [ios-resolution.com](https://www.ios-resolution.com/).
