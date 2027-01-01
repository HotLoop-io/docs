---
title: "Les, skriv og flytt filer i én mappe"
description: "Les, skriv, list og flytt filer, lag CSV eller Excel og les en PDF, alt innenfor én katalog du velger, og slått på som standard."
---

La en arbeidsflyt håndtere filer i én katalog du velger. Filstegene jobber i `HOTLOOP_CASCADE_FILES_DIR` og holder seg innenfor, så ingenting utenfor katalogen blir rørt. De leser, skriver, lister, flytter og sletter filer, lager CSV- eller Excel-filer og leser Excel eller teksten i en PDF. En trigger utløses når en fil dukker opp. Stegene er slått på: uten noe navn jobber de i `files/` inne i datakatalogen. Charten gir dem et eget volum montert på `/files`. Sett variabelen til `off` for å slå dem av.
