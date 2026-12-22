# Clash Daemon

## Automatic Balagan sign-in restoration

The Worker supports `/auth/restore`, a proof-bound silent hub authorization check. Existing local sessions bypass another handoff. On first entry per tab, an existing Balagan session signs the game in without a password form. A true guest returns without a forced login. A per-tab marker prevents redirect loops; it contains no credentials. Menus refresh identity after mobile visibility or back/forward restoration. Active games never trigger an automatic navigation. Cookies stay host-scoped, Secure, HttpOnly and SameSite=Lax. Token and gameplay rules are unchanged.

Regression tests cover existing-session bypass, silent guest restoration and explicit proof-bound sign-in. Production checks exercise anonymous redirect chains; authenticated behavior is covered with isolated fixtures rather than real account credentials.

## Match preferences
Quick Match searches for two seconds and permits CPU fill. Humans only has a separate queue with a 30-second limit. Leaving forfeits the seat. No official standings or rewards apply to live games. Graphics resolution preferences and recent results stay on this device.
