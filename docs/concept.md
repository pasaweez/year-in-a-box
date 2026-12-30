# Concept

## Problem

I keep a bingo card of my goals on my lock screen, and I made it by hand in Canva. Each time I finished a goal, I did this again:

- fix the template
- put the words in the square
- put a red circle on the square, and line it up
- export (the free export was not sharp for me)
- set the wallpaper on the iPhone

I know this problem from one person, me. I do not know how many other people have it.

## Idea

Write goals, tick one, and tap one button. The site does the layout, the marks, the sharp picture, and the lock screen.

| Work by hand | What the site does |
|---|---|
| Template | Starts with a finished card. You change colors, fonts, corners, and the number of squares. |
| Words in a square | Breaks lines between Thai words, and picks one text size that fits all squares. |
| Red circle | One tap puts the mark in the center. |
| Export not sharp | Draws the picture at the real pixel size of the screen. |
| Set it again each time | A shortcut gets the new picture and sets the wallpaper. |

## Parts

- **Page:** the editor, and one drawing code for the preview, the picture, and the lock screen.
- **Server:** keeps the card and its last two pictures in SQLite: one for the Lock Screen, one for the Home Screen.
- **Shortcut:** one file for all users. The page gives it the picture link.

The card link and the picture link have different keys. A person with the picture link cannot open the card.

## Decisions

- **No login.** A private link and a PIN of 4 to 6 digits. Five wrong tries lock the card for 15 minutes.
- **The card is on the server, not only in the browser.** Safari [deletes data that a page saved](https://webkit.org/tracking-prevention/) after 7 days with no use of the site. A person who ticks once a month could lose the card. One card can also be open on many devices.
- **An old tab never writes over new work.** Each save sends the version number of the card. When the server has a newer version, the page loads it and asks you to make the change again.
- **One more tap after a tick.** The picture must be on the server before the shortcut can get it, so the "Update" button comes after the save.
- **The page finds out that the shortcut is missing after the tap, not before.** Safari has no way to ask. Apple [does not say](https://support.apple.com/guide/shortcuts/use-x-callback-url-apdcd7f20a6f/ios) what `x-error` does when the shortcut does not exist. Only the shortcut asks for the Home Screen picture, so the server counts that. The page waits up to 7 seconds for the count to go up.

- **The limit on new cards is for each address, in memory.** The site keeps no list of IP addresses on disk. A restart sets the count to zero, and the limit on the size of the database still holds.
- **The address of a picture ends in `.png/`, with a slash.** Cloudflare kept addresses that end in `.png` for a year, so a deleted card could still be seen. With the slash it does not keep them.
- **The site loads nothing from other companies.** The fonts are in the repo, so opening a card tells no font server about it.

## Left out

Login, friends, goals written by AI, payment, photo filters, and auto update on Android and desktop.
