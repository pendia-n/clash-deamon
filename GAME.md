# Clash Daemon

## Automatic Balagan sign-in restoration

The Worker supports `/auth/restore`, a proof-bound silent hub authorization check. Existing local sessions bypass another handoff. On first entry per tab, an existing Balagan session signs the game in without a password form. A true guest returns without a forced login. A per-tab marker prevents redirect loops; it contains no credentials. Menus refresh identity after mobile visibility or back/forward restoration. Active games never trigger an automatic navigation. Cookies stay host-scoped, Secure, HttpOnly and SameSite=Lax. Token and gameplay rules are unchanged.

Regression tests cover existing-session bypass, silent guest restoration and explicit proof-bound sign-in. Production checks exercise anonymous redirect chains; authenticated behavior is covered with isolated fixtures rather than real account credentials.

## Match preferences
Multiplayer groups players for up to two seconds and fills open seats with labelled bots. Leaving forfeits the seat. Live results are separate from solo rankings. Graphics resolution preferences and recent results stay on this device.

## Multiplayer settlement

First place can earn 3 tokens for up to 2 wins a day. At least two distinct signed-in players must actively compete. One paid win per pair per game each day. The four games share a 10-token daily limit, resetting at 00:05 UTC+3. The last prize may be smaller. No prize passes down if a guest or bot wins. Each qualifying participant needs 15 seconds of regular reports and at least three distinct progress samples. Only the server sends settlement requests, with a match ID for safe retries. Standings rely on validated client reports, not a fully server-simulated game.
