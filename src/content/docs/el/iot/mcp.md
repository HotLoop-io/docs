---
title: "Πρόσβαση για πράκτορες"
description: "Αφήστε έναν πράκτορα να διαβάζει όλο το εργοστάσιο και να αγγίζει μόνο όσα έχετε οπλίσει, μέσω της πύλης εγγραφής, με λόγο σε κάθε εγγραφή."
---

:::note[Καλύπτει και ό,τι έρχεται]
Μέρος αυτής της σελίδας είναι νεότερο από το HotLoop core 4.33.1, οπότε οι [σημειώσεις έκδοσης](/el/releases/) λένε τι κρατά η εγκατάστασή σας.
:::

Οι πράκτορές σας μπορούν να διαβάζουν και να χειρίζονται το εργοστάσιο μέσα από μία ελεγχόμενη πόρτα. Το Gateway μιλά MCP και προς τις δύο κατευθύνσεις, οπότε ένας πράκτορας καλεί το HotLoop και ένας κανόνας αυτοματισμού καλεί ένα εργαλείο αλλού.

Ο κανόνας σχεδιασμού είναι ότι **ένας πράκτορας είναι καλών όπως κάθε άλλος**. Τα εργαλεία διαβάζουν από την ίδια κρυφή μνήμη που διαβάζει το UI και γράφουν μέσα από την ίδια πύλη που γράφει το UI. Δεν υπάρχει προνομιακή διαδρομή, παράκαμψη ή ξεχωριστή πολιτική. Ένας πράκτορας δεν μπορεί να κάνει καμία εγγραφή που θα απορριπτόταν σε έναν χειριστή, και μια εγγραφή που πετυχαίνει καταγράφεται στον ίδιο πίνακα ελέγχου με το `mcp:` μπροστά από τον εκτελεστή.

## Παροχή

### Μέσω HTTP

Είναι ενεργό από προεπιλογή στο `/mcp` στη θύρα της εφαρμογής. Το προστατεύει ένα bearer token και το chart δημιουργεί αυτό το token στο Secret της έκδοσης.

```bash
kubectl -n hotloop get secret <release> \
  -o jsonpath='{.data.mcp-token}' | base64 -d
```

Μέσα στο cluster, το endpoint είναι:

```
http://<release>.<namespace>.svc.cluster.local:8080/mcp
```

Ο έλεγχος του token βρίσκεται μπροστά από τον χειριστή, οπότε ένας μη πιστοποιημένος καλών δεν μπορεί ούτε να απαριθμήσει τι υπάρχει. Αν αφήσετε το `mcp.token` κενό, το chart δημιουργεί ένα, η προεπιλεγμένη εγκατάσταση δεν είναι κατά λάθος η ανοιχτή. Συνδυάστε το με το NetworkPolicy· ένα token είναι δεύτερη γραμμή άμυνας, όχι η μοναδική.

Το endpoint δεν είναι ποτέ ανοιχτό. Τρέξτε το εκτελέσιμο χωρίς `HOTLOOP_MCP_TOKEN` (μια μονάδα Quadlet, ένα γυμνό `hotloop`) και δημιουργεί ένα token στην πρώτη εκκίνηση. Το κρατά στη βάση του, οπότε το ίδιο επιστρέφει μετά από επανεκκίνηση, σε κάθε replica και μετά από επαναφορά. Το `hotloop mcp-token` το τυπώνει (το log λέει ότι δημιούργησε ένα, και ποτέ ποιο είναι). Ορίστε `HOTLOOP_MCP_TOKEN` για να διαλέξετε το δικό σας· με ορισμένο `HOTLOOP_MCP_OIDC_*` το endpoint δέχεται σύνδεση και δεν κρατά δικό του token. Ένας πελάτης που παλιά συνδεόταν σε ένα γυμνό εκτελέσιμο χωρίς τίποτα παίρνει τώρα `401` μέχρι να στείλει `Authorization: Bearer <that token>`.

### Με σύνδεση Vord ή δήλωση hub

Το στατικό token λέει ποιος πελάτης κάλεσε· δεν μπορεί να πει ποιο άτομο. Με ορισμένο OIDC, το `/mcp` δέχεται επίσης `Authorization: Bearer <jwt>`, και το email του επαληθευμένου ατόμου γίνεται ο ενεργών του ελέγχου: μια εγγραφή καταγράφεται ως `mcp:support@example.com` αντί για `mcp:<client name>`. Η συμπεριφορά χωρίς αυτό είναι αμετάβλητη, και το στατικό token συνεχίζει να δουλεύει δίπλα του (χωρίς ορισμένο στατικό token, μπαίνει μόνο ένα επαληθευμένο JWT).

| Μεταβλητή | Τιμή chart | Κάνει |
|---|---|---|
| `HOTLOOP_MCP_OIDC_ISSUER` | `mcp.oidc.issuer` | το URL του realm Vord· δέχεται τα access tokens του |
| `HOTLOOP_MCP_OIDC_AUDIENCE` | `mcp.oidc.audience` | το `aud` που πρέπει να φέρει κάθε token· απαιτείται με οποιοδήποτε από αυτά τα δύο |
| `HOTLOOP_MCP_OIDC_HUB_JWKS_URL` | `mcp.oidc.hubJwksUrl` | τα κλειδιά δηλώσεων του hub ταυτότητας· δέχεται τις δηλώσεις του |
| `HOTLOOP_MCP_OIDC_REQUIRED_ROLE` | `mcp.oidc.requiredRole` | ρόλος realm που πρέπει να έχει ο καλών |
| `HOTLOOP_MCP_OIDC_WRITE_ROLE` | `mcp.oidc.writeRole` | περιορίζει τις εγγραφές ανά καλούντα, βλ. παρακάτω |

Ένα token πρόσβασης Vord ελέγχεται απέναντι στο JWKS του εκδότη, που βρίσκεται μέσω του εγγράφου ανακάλυψής του, κρατιέται στην κρυφή μνήμη δέκα λεπτά και ξαναφέρνεται σε άγνωστο `kid`. Περνούν μόνο RS256 ή ES256. Το token χρειάζεται `iss` ίσο με τον εκδότη, `aud` που περιέχει το κοινό, `exp` και `nbf` με 30 s ανοχή, και claim `email` (ή `preferred_username`). Το Vord βάζει από προεπιλογή μόνο το `account` στο `aud`. Δώστε στο client scope έναν audience mapper για το κοινό που ορίζετε.

Μια δήλωση hub είναι `typ` `fb-assert+jwt`, EdDSA, `iss` `fireball-hub`, `aud` το διαμορφωμένο κοινό (το άρθρωμα Hub στέλνει `hotloop`), μη ληγμένη, υπογεγραμμένη από κλειδί του JWKS του Hub. Δεν υπάρχει cache αποτροπής επανάληψης `jti`: μία κλήση εργαλείου είναι πολλά αιτήματα HTTP (initialize, μετά η κλήση) που φέρουν την ίδια δήλωση, η οποία ζει 60 s. Όταν το Hub λέει ότι η κλήση ενεργεί για κάποιον άλλον (`acting_as`), ο ενεργών διαβάζεται `mcp:<email> for <acting_as email>`.

Οι εγγραφές εξακολουθούν να χρειάζονται `HOTLOOP_ALLOW_WRITES`, τον γενικό διακόπτη· ένα token δεν τον διευρύνει ποτέ. Το `HOTLOOP_MCP_OIDC_WRITE_ROLE` τις περιορίζει ανά καλούντα: το `hotloop:hotloop.write` σημαίνει τον ρόλο πελάτη Vord `hotloop.write` στον πελάτη `hotloop` (`resource_access.hotloop.roles`), ένα γυμνό όνομα σημαίνει ρόλο realm, και μια δήλωση Hub πρέπει να φέρει το όνομα του ρόλου στο `abilities`. Ένας καλών χωρίς αυτόν μπορεί να διαβάζει αλλά τα `write_tag`, `call_service`, `run_script`, `apply_recipe`, `trigger_automation` και κάθε εργαλείο που αλλάζει διαμόρφωση αρνούνται. Το στατικό token δεν περιορίζεται από αυτόν.

### Μέσω stdio

Το ίδιο εκτελέσιμο σερβίρει MCP σε stdin και stdout με `--mcp-stdio`, για έναν πελάτη που το εκκινεί απευθείας. Ξεκινά και όλα τα υπόλοιπα, ώστε ο πράκτορας να βλέπει ένα ζωντανό εργοστάσιο και όχι έναν κούφιο διακομιστή.

```json
{
  "mcpServers": {
    "hotloop": {
      "command": "/usr/local/bin/hotloop",
      "args": ["--mcp-stdio"],
      "env": {
        "HOTLOOP_DB_HOST": "timescale.plant.local",
        "HOTLOOP_DB_PASSWORD": "…"
      }
    }
  }
}
```

Σε λειτουργία stdio όλη η καταγραφή πηγαίνει στο stderr. Ό,τι γραφτεί στο stdout θα χαλούσε τη ροή του πρωτοκόλλου.

## Εργαλεία

Εκατόν ογδόντα επτά από αυτά: είκοσι επτά που διαβάζουν το εργοστάσιο και του δίνουν εντολές, εβδομήντα πέντε που αλλάζουν τη ρύθμισή του ([παρακάτω](#αλλαγή-διαμόρφωσης)), σαράντα δύο αναγνώσεις και δοκιμαστικές εκτελέσεις που τα συνοδεύουν ([παρακάτω](#αναγνώσεις-και-δοκιμαστικές-εκτελέσεις)) και σαράντα τρία για τη διαχείριση ([παρακάτω](#διαχείριση)).

| Εργαλείο | Τι κάνει |
|---|---|
| `get_plant_status` | συσκευές σε σύνδεση, εκκρεμείς συναγερμοί, αν οι εγγραφές είναι ενεργές |
| `list_devices` | κάθε συσκευή με πρωτόκολλο, διεύθυνση, κατάσταση, αριθμό tags |
| `describe_device` | μία συσκευή αναλυτικά, με τα tags και στατιστικά polling |
| `list_tags` | αναζητά στον κατάλογο ανά συσκευή, όνομα ή περιγραφή |
| `read_tag` | τρέχουσες τιμές, με ποιότητα |
| `query_history` | ιστορικές αναγνώσεις, ακατέργαστες ή ομαδοποιημένες |
| `write_tag` | **διατάζει ένα tag** |
| `list_alarms` | συναγερμοί και οι καταστάσεις τους κατά ISA-18.2 |
| `ack_alarm` | επιβεβαιώνει εκ μέρους ενός χειριστή |
| `list_automations` | κανόνες, αριθμός εκτελέσεων, τελευταίο αποτέλεσμα |
| `trigger_automation` | εκτελεί έναν κανόνα τώρα |
| `describe_protocol` | τι μιλά πραγματικά αυτό το build |
| `recent_events` | το αρχείο καταγραφής συστήματος, για να βρεθεί τι έγινε και με ποια σειρά |
| `list_entities` | βρίσκει οντότητες ανά domain, κόμβο εξοπλισμού ή ετικέτα, με τις υπηρεσίες που δέχεται η καθεμία |
| `get_states` | τρέχουσα κατάσταση μίας ή περισσότερων οντοτήτων, με ποιότητα και χαρακτηριστικά |
| `call_service` | **διατάζει μια οντότητα**: `switch.turn_on`, `number.set_value` |
| `get_logbook` | μία χρονογραμμή αλλαγών κατάστασης, εγγραφών, συναγερμών, εκτελέσεων και αλλαγών διαμόρφωσης, ανά οντότητα, κόμβο εξοπλισμού, ενεργούντα ή είδος |
| `list_scripts` | τα σενάρια του εργοστασίου, τα πεδία που δέχεται το καθένα, αν τρέχει, η τελευταία εκτέλεσή του |
| `run_script` | **εκτελεί ένα σενάριο**, ή ρωτά με `dryRun` τι θα έκανε αυτή τη στιγμή |
| `list_recipes` | οι συνταγές του εργοστασίου: στόχοι με σειρά, παράμετροι, προϋπόθεση, έκδοση, τελευταία εφαρμογή |
| `validate_recipe` | θα εφαρμοζόταν μια συνταγή τώρα; κάθε λόγος για τον οποίο θα απορριπτόταν· δεν γράφεται τίποτα |
| `apply_recipe` | **εφαρμόζει μια συνταγή**: ελέγχεται ολόκληρη, γράφεται με σειρά, διαβάζεται πίσω |
| `list_blueprints` | τα blueprints που συμπληρώνουν οι άνθρωποι για να φτιάξουν κανόνες, οι είσοδοι και οι εκδόσεις τους |
| `preview_blueprint` | ο κανόνας που θα έφτιαχνε ένα blueprint με δεδομένες εισόδους, και τι θα έκανε τώρα· δεν φτιάχνει τίποτα |
| `find_network_client` | πού είναι μια συσκευή στο δίκτυο του εργοστασίου: η θύρα switch της, αν η θύρα έχει σύνδεση, πότε την είδε τελευταία η κονσόλα UniFi και, για μια παρακολουθούμενη, πού ανήκει και αν μετακινήθηκε |
| `get_network_topology` | το δίκτυο του εργοστασίου όπως το σχεδιάζει η κονσόλα UniFi: τι είναι συνδεδεμένο σε τι, η κατάσταση κάθε συσκευής, και οι συσκευές HotLoop που χάνουν το δίκτυό τους αν πέσει |
| `get_network_events` | τα νεότερα γεγονότα που έχει αναφέρει μια κονσόλα UniFi, και αν το websocket γεγονότων είναι ζωντανό |

### Οντότητες

Μια οντότητα είναι αυτό που οι άνθρωποι ονομάζουν ένα πράγμα στο εργοστάσιο, `sensor.zone_1_temperature` ή `switch.conveyor_run`, που τυλίγει ένα ή περισσότερα tags. Βλ. [Οντότητες](/el/iot/entities/). Για έναν πράκτορα είναι συνήθως η καλύτερη λαβή: το όνομα σημαίνει κάτι, και η οντότητα ξέρει τι μπορείτε να της κάνετε.

Το `list_entities` φιλτράρει με `domain`, με `equipment`, με `label` και με `query`, μια υποσυμβολοσειρά του entity_id ή του ονόματος. Ένα `equipment` είναι ένας κόμβος του δέντρου εξοπλισμού με id, όνομα ή διαδρομή ονομάτων όπως `Plant A/Packing`. Ταιριάζει με ό,τι είναι σε αυτόν ή κάτω από αυτόν, και η δική της θέση μιας οντότητας υπερισχύει αυτής της συσκευής της. Μια `label` είναι label_id ή όνομα, και μια οντότητα ταιριάζει αν τη φέρει η ίδια ή η συσκευή της. Κάθε αποτέλεσμα φέρει την τρέχουσα κατάσταση και ποιότητά του και τις υπηρεσίες που δέχεται, ως `domain.service`. Μια οντότητα χωρίς υπηρεσίες είναι μόνο για ανάγνωση. Οι υπηρεσίες προέρχονται από το επίπεδο οντοτήτων, οπότε ένα domain που αποκτά μία εκεί εμφανίζεται εδώ χωρίς αλλαγή.

Το `get_states` δέχεται `entity_ids` και απαντά για καθεμία με την κατάσταση, την ποιότητα, τα χαρακτηριστικά και το `last_changed`. Κρατά την ίδια γραμμή με το `read_tag`: μια κατάσταση `unknown` ή `unavailable` απαντάται με σημείωση ότι δεν είναι τιμή, μια απενεργοποιημένη οντότητα λέει ότι είναι απενεργοποιημένη αντί να λείπει, και η κακή ποιότητα γράφεται ρητά.

Το `call_service` δέχεται `domain`, `service`, `entity_id`, `data` και **υποχρεωτικό** `reason`:

```
> call_service domain=number service=set_value entity_id=number.press_01_sp
    data={"value": 212.5} reason="operator asked for 212.5 on zone 1"
Called number.set_value on number.press_01_sp (was 210). Writes: 212.5 to press-01/Setpoint: written
```

Περνά από το `entity.Services`, τον ίδιο εκτελεστή που χρησιμοποιεί το `POST /api/services/...`, που μετατρέπει την κλήση σε εγγραφές μέσω του Safe writes. Δείτε [Εγγραφή](#εγγραφή).

### Το δίκτυο

Το `find_network_client` απαντά στο πρώτο ερώτημα για ένα PLC που σώπασε: είναι το PLC ή η θύρα switch του; Δώστε του `deviceId` και ακολουθεί τον επιβεβαιωμένο σύνδεσμο αυτής της συσκευής ως τον πελάτη της UniFi· δώστε του `query` (μια MAC, μια IP ή μέρος ονόματος) και ψάχνει σε κάθε κονσόλα που διαβάζει το HotLoop. Διαβάζει την τελευταία ανάγνωση του driver UniFi, ποτέ την κονσόλα, οπότε ένας πράκτορας που ρωτά σε βρόχο δεν κοστίζει τίποτα στην κονσόλα. Αυτό σημαίνει επίσης ότι ένας βοηθός `--mcp-stdio` απαντά ότι καμία κονσόλα δεν διαβάζεται στη διεργασία του: δεν συνδέεται ποτέ σε κάποια, επειδή το Gateway δίπλα του κρατά ήδη τη συνεδρία. Ρωτήστε το endpoint του Gateway. Βλ. [UniFi Network](/el/iot/unifi/).

Το `get_network_topology` είναι ο χάρτης: κάθε switch, access point και gateway κάτω από αυτό στο οποίο είναι συνδεδεμένο, με τη θύρα και στα δύο άκρα, τη σύνδεση, πόσοι clients είναι πάνω της, και οι συσκευές HotLoop που είναι συνδεδεμένες με client από κάτω. Αυτό το τελευταίο είναι η ακτίνα της ζημιάς, επειδή κατονομάζει τα PLC που χάνουν το δίκτυό τους αν φύγει αυτό το switch. Ένα switch που η κονσόλα απαριθμεί ως συνδεδεμένο σε τίποτα το λέει και δεν κρεμιέται από το gateway. Το `get_network_events` είναι τα νεότερα συμβάντα της κονσόλας, το νεότερο πρώτο, με τη δική της πρότασή της, σημαία προειδοποίησης όπου η κονσόλα το θεωρεί αρνητικό, και αν το websocket συμβάντων είναι ζωντανό. Και τα δύο δέχονται το `deviceId` της κονσόλας, που μπορεί να παραλειφθεί όταν το HotLoop διαβάζει μόνο μία. Και τα δύο διαβάζουν την τελευταία ανάγνωση του προγράμματος οδήγησης όπως το `find_network_client`, οπότε δεν κοστίζουν τίποτα στην κονσόλα. Σε έναν βοηθό `--mcp-stdio` λένε το ίδιο πράγμα: καμία κονσόλα δεν διαβάζεται σε αυτή τη διεργασία. Τα παλαιότερα συμβάντα είναι στο `get_logbook`, καταχωρισμένα κάτω από το switch ή το access point για το οποίο αφορούσαν.

### Το ημερολόγιο

Το `get_logbook` είναι η χρονογραμμή που σερβίρει το `GET /api/logbook` (δείτε [Logbook](/el/iot/logbook/)): αλλαγές κατάστασης, εγγραφές, μεταβάσεις συναγερμών, εκτελέσεις αυτοματισμών και αλλαγές ρύθμισης, το νεότερο πρώτο. Περιορίζεται με `entity`, με `equipment`, με `actor`, με `kinds`, και με `minutes` πίσω (προεπιλογή μια ημέρα). Ένα `equipment` είναι id, όνομα ή διαδρομή, και ό,τι είναι κάτω από αυτό, και ένα όνομα που ταιριάζει σε δύο κόμβους είναι σφάλμα που τους απαριθμεί και τους δύο. Ένα `actor` είναι μέρος του ονόματος, οπότε το `mcp:` βρίσκει ό,τι έκανε οποιοσδήποτε πράκτορας. Μια σελίδα με κι άλλα μετά τελειώνει λέγοντας τι να περάσετε ως `before` για την επόμενη. Για το «τι έγινε πριν πάει στραβά» είναι το καλύτερο `recent_events`: οι αλλαγές κατάστασης του ίδιου του εξοπλισμού είναι μέσα, και οι γραμμές του Safe writes δεν είναι μέσα δύο φορές.

### Σενάρια

Ένα script είναι μια ονομασμένη ακολουθία βημάτων που κάποιος έγραψε μία φορά, όπως ο κύκλος CIP ή ο καθαρισμός γραμμής. Έτσι ένας πράκτορας εκτελεί τη δική του διαδικασία του εργοστασίου αντί να επινοεί μία (δείτε [Scripts](/el/iot/scripts/)). Το `list_scripts` λέει τι παίρνει το καθένα. Το `run_script` παίρνει `scriptId`, `fields`, ένα **υποχρεωτικό** `reason` και δύο διακόπτες:

- Το `dryRun: true` διατρέχει το σενάριο απέναντι στο εργοστάσιο όπως είναι και λέει, βήμα προς βήμα, τι θα γραφόταν και το πρώτο που θα απέρριπτε η πύλη, με τα λόγια της πύλης. Τίποτα δεν γράφεται ή ελέγχεται. Ρωτήστε αυτό πρώτα.
- Το `wait: true` απαντά όταν η εκτέλεση έχει τελειώσει, με το αποτέλεσμα και το ίχνος της. Χωρίς αυτό η απάντηση είναι το id εκτέλεσης, και το `list_scripts` ή το `get_logbook` με `kinds: ["script"]` λέει πώς τελείωσε.

Η εκτέλεση ανήκει στο σενάριο, ως `script:<id>`, με την πηγή `mcp`, οπότε κάθε εγγραφή που κάνει συναντά την πύλη ακριβώς όπως το `write_tag`. Με απενεργοποιημένες εγγραφές (`HOTLOOP_ALLOW_WRITES`), το `run_script` αρνείται πριν τρέξει οτιδήποτε, όπως το `trigger_automation`· μια δοκιμαστική εκτέλεση απαντάται παρ' όλα αυτά, και λέει ότι ο διακόπτης είναι ο λόγος.

### Συνταγές

Μια συνταγή είναι ένα σύνολο τιμών-στόχων που το εργοστάσιο εφαρμόζει μαζί, μια ποιότητα προϊόντος ή μια αλλαγή παρτίδας, ώστε ένας πράκτορας να φορτώνει τους δικούς του αριθμούς του εργοστασίου αντί να τους γράφει έναν έναν. Βλ. [Συνταγές σημείων ρύθμισης](/el/iot/recipes/). Το `list_recipes` δείχνει τους στόχους καθεμιάς με σειρά και τις παραμέτρους που δέχεται. Το `validate_recipe` ρωτά αν μια θα εφαρμοζόταν τώρα και δίνει κάθε λόγο για τον οποίο όχι, χωρίς να γράφει τίποτα. Το `apply_recipe` δέχεται `recipeId`, `params`, προαιρετικό `version` και **υποχρεωτικό** `reason`.

Ελέγχεται πρώτα ολόκληρη και απορρίπτεται ολόκληρη, χωρίς να γραφτεί τίποτα, αν κάποια τιμή θα απορριπτόταν· οι τιμές εκτός εύρους απορρίπτονται, ποτέ δεν προσαρμόζονται. Μετά οι στόχοι φεύγουν με σειρά κάτω από ένα id κλήσης, ο πρώτος που αποτυγχάνει σταματά τους υπόλοιπους, και τίποτα δεν αναιρείται. Η απάντηση λέει, στόχο προς στόχο, τι έφυγε και αν η συσκευή διάβασε πίσω την τιμή. Οι εγγραφές είναι του πράκτορα, με την πηγή `mcp`, οπότε η πύλη ισχύει για καθεμία· με απενεργοποιημένες εγγραφές (`HOTLOOP_ALLOW_WRITES`), το `apply_recipe` αρνείται πριν ελεγχθεί οτιδήποτε. Μια συνταγή που ονομάζει δική της άδεια εφαρμογής είναι για τους ανθρώπους στους οποίους έχει δοθεί, και ένας πράκτορας δεν είναι ένας από αυτούς.

### Blueprints

Ένα blueprint είναι ένας κανόνας που γράφτηκε μία φορά με τυποποιημένα κενά: ποιος κινητήρας, πόση ώρα, ποιο όριο. Βλ. [Blueprints](/el/iot/blueprints/). Το `list_blueprints` λέει τι δέχεται το καθένα. Το `preview_blueprint` δέχεται `blueprintId`, `automationId` και `inputs`, και απαντά με τον κανόνα που θα έφτιαχνε και τι θα έκανε αυτός ο κανόνας αν ενεργοποιούνταν τώρα, με κάθε εγγραφή να υπόκειται στους ελέγχους της πύλης. Οι είσοδοι ελέγχονται ακριβώς όπως τις ελέγχει η οθόνη: εκτός εύρους απορρίπτεται, δεν προσαρμόζεται.

Το `instantiate_blueprint` φτιάχνει τον κανόνα, από τη διαδρομή που χρησιμοποιεί η οθόνη Blueprints: οι ίδιοι έλεγχοι, και ο κανόνας μπαίνει στο ημερολόγιο με τον πράκτορα ως αυτόν που τον έφτιαξε. Ένας κανόνας είναι μόνιμη εντολή να δίνεται εντολή στον εξοπλισμό κάθε φορά που ενεργοποιείται η σκανδάλη του, οπότε ο πράκτορας κοιτά πρώτα: το `preview_blueprint` δεν αποθηκεύει τίποτα και δεν γράφει τίποτα, και απαντιέται είτε οι εγγραφές είναι ενεργές είτε όχι. Κάθε εγγραφή που κάνει στη συνέχεια ο κανόνας που φτιάχτηκε συναντά το Safe writes, όπως για κανόνα που έφτιαξε άνθρωπος. Δείτε [Αλλαγή της ρύθμισης](#αλλαγή-διαμόρφωσης).

## Αλλαγή διαμόρφωσης

Ό,τι μπορεί να διαβάσει ένας πράκτορας, μπορεί να το αλλάξει. Τα εργαλεία παραπάνω που διαβάζουν το εργοστάσιο έχουν αντίστοιχα που το αλλάζουν, εβδομήντα από αυτά. Κανένα δεν είναι δεύτερη υλοποίηση. Καθένα είναι μία διαδρομή του REST API, και μια κλήση τρέχει μέσα από τον δικό της handler της διαδρομής. Η επικύρωση, ο έλεγχος δικαιωμάτων, η επαναφόρτωση του runtime και η γραμμή ελέγχου είναι της διαδρομής, με τον πράκτορα ως χρήστη (`mcp:<client>`, ή `mcp:<email>` με σύνδεση Vord). Μια συσκευή χωρίς πρόγραμμα οδήγησης απορρίπτεται με τα λόγια που δείχνει η οθόνη. Το ίδιο ισχύει για έναν κανόνα που δεν μεταγλωττίζεται, μια είσοδο blueprint εκτός εύρους και ένα tag για το οποίο δεν έχει γίνει δεκτή η ανακαλυφθείσα συσκευή. Τίποτα δεν αλλάζει.

Καθένα δέχεται τις τιμές διαδρομής της διαδρομής με όνομα (`id`, `device`, `name`...), `body`, το ίδιο JSON που δέχεται το API ([Το HTTP API](/el/iot/api/) έχει κάθε body), και **υποχρεωτικό** `reason`. Ο λόγος καταγράφεται ως γραμμή `config` στο αρχείο καταγραφής συστήματος δίπλα σε αυτή της ίδιας της διαδρομής, με αναφορά σε ό,τι άλλαξε.

```
> save_tag reason="the setpoint, writable between 0 and 100" body={"deviceId":"press-01",
    "name":"Setpoint","address":"holding:5:uint16","dataType":"int16","enabled":true,
    "writable":true,"hasRange":true,"minValue":0,"maxValue":100}
save_tag done.
{ ...the tag as stored... }
```

Ό,τι στέκεται μπροστά τους είναι ό,τι στέκεται μπροστά από το `write_tag`, χωρίς τον γενικό διακόπτη, επειδή ούτε οι οθόνες τον χρειάζονται για να αλλάξουν διαμόρφωση:

1. Το `HOTLOOP_ALLOW_MCP_WRITES`, ενεργό από προεπιλογή, πρέπει να είναι ενεργό.
2. Ένας καλών με ορισμένο `HOTLOOP_MCP_OIDC_WRITE_ROLE` πρέπει να τον έχει.
3. Η κλήση φέρει μία άδεια, αυτή που ζητά η διαδρομή της (η τρίτη στήλη παρακάτω), και τίποτα άλλο. Μια διαδρομή απαντά σε έναν πράκτορα όπως απαντά σε άνθρωπο χωρίς αυτή την άδεια, και ένα τεστ δεσμεύει κάθε γραμμή του πίνακα σε πραγματική διαδρομή και στην άδεια που ζητά αυτή η διαδρομή.
4. Ένας λόγος.

Η διάταξη εξοπλισμού παραμένει `write_tag`, `call_service`, `run_script`, `apply_recipe` και `trigger_automation` με ενεργό το `HOTLOOP_ALLOW_WRITES` και με το σήμα εγγράψιμου και το εύρος του tag να τηρούνται. Το να γίνει ένα tag, ένας κανόνας, ένα σενάριο ή μια συνταγή εγγράψιμο είναι διαμόρφωση: δεν διατάσσει τίποτα μέχρι να χρησιμοποιηθεί, και ό,τι διατάσσει τότε περνά από την πύλη.

Οι ίδιες οι λειτουργίες του διαχειριστή είναι επίσης εργαλεία, στην ενότητα [Διαχείριση](#διαχείριση) παρακάτω. Η αποδοχή μιας ανακαλυφθείσας συσκευής είναι εδώ, όπως στην οθόνη· τα σημεία πάνω της πρέπει ακόμη να οπλιστούν για εγγραφή ένα ένα.

Τα εργαλεία υπάρχουν και στο `--mcp-stdio`: η διεργασία χτίζει τον ίδιο διακομιστή API και δεν ανοίγει ποτέ τη θύρα του.

**Συσκευές και tags**

| Εργαλείο | Διαδρομή | Άδεια |
|---|---|---|
| `save_device` | `POST /api/devices` | `devices.write` |
| `delete_device` | `DELETE /api/devices/{id}` | `devices.write` |
| `set_device_enabled` | `POST /api/devices/{id}/enabled` | `devices.write` |
| `import_device_tags` | `POST /api/devices/{id}/import` | `tags.write` |
| `save_tag` | `POST /api/tags` | `tags.write` |
| `delete_tag` | `DELETE /api/tags/{device}/{name}` | `tags.write` |
| `set_device_labels` | `PUT /api/devices/{id}/labels` | `equipment.write` |
| `set_device_network` | `PUT /api/devices/{id}/network` | `devices.write` |
| `clear_device_network` | `DELETE /api/devices/{id}/network` | `devices.write` |

**Ανακάλυψη και brokers**

| Εργαλείο | Διαδρομή | Άδεια |
|---|---|---|
| `accept_discovered_device` | `POST /api/discovery/{source}/{key}/accept` | `devices.write` |
| `ignore_discovered_device` | `POST /api/discovery/{source}/{key}/ignore` | `devices.write` |
| `unignore_discovered_device` | `POST /api/discovery/{source}/{key}/unignore` | `devices.write` |
| `apply_discovery_review` | `POST /api/discovery/{source}/{key}/review/apply` | `devices.write` |
| `reject_discovery_review` | `POST /api/discovery/{source}/{key}/review/reject` | `devices.write` |
| `accept_network_find` | `POST /api/network-discovery/{key}/accept` | `devices.write` |
| `ignore_network_find` | `POST /api/network-discovery/{key}/ignore` | `devices.write` |
| `unignore_network_find` | `POST /api/network-discovery/{key}/unignore` | `devices.write` |
| `probe_network` | `POST /api/network-discovery/probe` | `devices.write` |
| `create_mqtt_broker` | `POST /api/mqtt/brokers` | `devices.write` |
| `update_mqtt_broker` | `PUT /api/mqtt/brokers/{id}` | `devices.write` |
| `delete_mqtt_broker` | `DELETE /api/mqtt/brokers/{id}` | `devices.write` |
| `probe_integration` | `POST /api/integrations/{id}/probe` | `devices.write` |
| `setup_integration` | `POST /api/integrations/{id}/setup` | `devices.write` |

**UniFi**

| Εργαλείο | Διαδρομή | Άδεια |
|---|---|---|
| `mark_unifi_network_ot` | `PUT /api/unifi/{id}/networks/{network}` | `devices.write` |
| `accept_unifi_known_device` | `PUT /api/unifi/{id}/networks/{network}/known/{mac}` | `devices.write` |
| `forget_unifi_known_device` | `DELETE /api/unifi/{id}/networks/{network}/known/{mac}` | `devices.write` |
| `accept_all_unifi_known_devices` | `POST /api/unifi/{id}/networks/{network}/accept-all` | `devices.write` |
| `create_unifi_starter_alarms` | `POST /api/unifi/{id}/starter-alarms` | `alarms.write` |

**Οντότητες, βοηθοί, εξοπλισμός, ετικέτες**

| Εργαλείο | Διαδρομή | Άδεια |
|---|---|---|
| `create_entity` | `POST /api/entities` | `entities.write` |
| `update_entity` | `PUT /api/entities/{entity_id}` | `entities.write` |
| `delete_entity` | `DELETE /api/entities/{entity_id}` | `entities.write` |
| `create_energy_meter` | `POST /api/energy/meters` | `energy.write` |
| `update_energy_meter` | `PUT /api/energy/meters/{id}` | `energy.write` |
| `delete_energy_meter` | `DELETE /api/energy/meters/{id}` | `energy.write` |
| `set_camera_recording` | `PUT /api/cameras/{id}/recording` | `devices.write` |
| `record_camera_now` | `POST /api/cameras/{id}/record` | `devices.write` |
| `delete_camera_recording` | `DELETE /api/cameras/{id}/recording` | `devices.write` |
| `create_helper` | `POST /api/helpers` | `entities.write` |
| `update_helper` | `PUT /api/helpers/{entity_id}` | `entities.write` |
| `delete_helper` | `DELETE /api/helpers/{entity_id}` | `entities.write` |
| `create_equipment` | `POST /api/equipment` | `equipment.write` |
| `update_equipment` | `PUT /api/equipment/{id}` | `equipment.write` |
| `delete_equipment` | `DELETE /api/equipment/{id}` | `equipment.write` |
| `create_label` | `POST /api/labels` | `equipment.write` |
| `update_label` | `PUT /api/labels/{label_id}` | `equipment.write` |
| `delete_label` | `DELETE /api/labels/{label_id}` | `equipment.write` |

**Συναγερμοί**

| Εργαλείο | Διαδρομή | Άδεια |
|---|---|---|
| `save_alarm` | `POST /api/alarms` | `alarms.write` |
| `delete_alarm` | `DELETE /api/alarms/{id}` | `alarms.write` |
| `shelve_alarm` | `POST /api/alarms/{id}/shelve` | `alarms.ack` |
| `unshelve_alarm` | `POST /api/alarms/{id}/unshelve` | `alarms.ack` |

**Αυτοματοποιήσεις και blueprints**

| Εργαλείο | Διαδρομή | Άδεια |
|---|---|---|
| `save_automation` | `POST /api/automations` | `automations.write` |
| `delete_automation` | `DELETE /api/automations/{id}` | `automations.write` |
| `set_automation_enabled` | `POST /api/automations/{id}/enabled` | `automations.write` |
| `upgrade_blueprint_automation` | `POST /api/automations/{id}/blueprint-upgrade` | `blueprints.apply` |
| `instantiate_blueprint` | `POST /api/blueprints/{id}/instantiate` | `blueprints.apply` |
| `create_blueprint` | `POST /api/blueprints` | `blueprints.write` |
| `update_blueprint` | `PUT /api/blueprints/{id}` | `blueprints.write` |
| `delete_blueprint` | `DELETE /api/blueprints/{id}` | `blueprints.write` |
| `save_protocol_definition` | `POST /api/protocols/defs` | `protocols.write` |
| `delete_protocol_definition` | `DELETE /api/protocols/defs/{id}` | `protocols.write` |

**Σενάρια και συνταγές**

| Εργαλείο | Διαδρομή | Άδεια |
|---|---|---|
| `create_script` | `POST /api/scripts` | `scripts.write` |
| `update_script` | `PUT /api/scripts/{id}` | `scripts.write` |
| `delete_script` | `DELETE /api/scripts/{id}` | `scripts.write` |
| `stop_script` | `POST /api/scripts/{id}/stop` | `scripts.run` |
| `create_recipe` | `POST /api/recipes` | `recipes.write` |
| `capture_recipe` | `POST /api/recipes/capture` | `recipes.write` |
| `update_recipe` | `PUT /api/recipes/{id}` | `recipes.write` |
| `delete_recipe` | `DELETE /api/recipes/{id}` | `recipes.write` |

**Οθόνες Glass και ο πίνακας**

| Εργαλείο | Διαδρομή | Άδεια |
|---|---|---|
| `create_dashboard` | `POST /api/dashboards` | `dashboards.write` |
| `update_dashboard` | `PUT /api/dashboards/{id}` | `dashboards.write` |
| `delete_dashboard` | `DELETE /api/dashboards/{id}` | `dashboards.write` |
| `save_board` | `PUT /api/board` | `board.write` |

**Εισαγωγές**

| Εργαλείο | Διαδρομή | Άδεια |
|---|---|---|
| `import_codesys_alarms` | `POST /api/alarms/import/codesys` | `alarms.write` |
| `screen_import` | `POST /api/dashboards/import` | `dashboards.write` |
| `perspective_import` | `POST /api/dashboards/import/perspective` | `dashboards.write` |

Το `import_codesys_alarms` παίρνει το αρχείο που έγραψε το Export Alarms του IDE CODESYS, ως `contentBase64` ή ως `content`, με το `deviceId` στο οποίο ανήκουν οι συναγερμοί και, αν θέλετε, `application` και `defaultPriority`. Το `contentBase64` είναι τα bytes όπως είναι στον δίσκο, που το IDE γράφει σε UTF-16. Το `content` είναι το κείμενο, αν το έχετε ως κείμενο. Αφημένο μόνο του κάνει μόνο προεπισκόπηση: λέει ποιοι συναγερμοί θα περνούσαν και ποιοι όχι, δεν αποθηκεύει τίποτα, και δεν χρειάζεται λόγο. Με `apply` true τους αποθηκεύει ως ορισμούς συναγερμών, και τότε χρειάζεται λόγο και τον διακόπτη εγγραφής MCP όπως κάθε εργαλείο που αλλάζει ρύθμιση.

Το `screen_export` απαντά μια οθόνη Glass ως αρχείο οθόνης HotLoop ([Αρχεία οθόνης](/el/iot/screen-file/)), και το `screen_import` δέχεται ένα, σε αυτή την εγκατάσταση ή σε άλλη. Ρωτά πρώτα: το `dryRun` είναι true εκτός αν πείτε false, και μια δοκιμαστική εκτέλεση δεν αποθηκεύει τίποτα και απαντά με την αναφορά με κάθε πρόβλημα απαριθμημένο και τις αναφορές για `remap`. Μια πραγματική εισαγωγή χρειάζεται `dryRun` false, λόγο και τον διακόπτη εγγραφής MCP, και ένα id που υπάρχει απορρίπτεται εκτός αν το `replace` είναι true. Η οθόνη είναι δεδομένα του πελάτη, οπότε το αρχείο είναι ο τρόπος που μετακινείται μεταξύ εγκαταστάσεων, ποτέ κώδικας.

Το `perspective_import` παίρνει ένα έργο Ignition Perspective (αντίγραφο ασφαλείας gateway ή εξαγωγή έργου, ως `archiveBase64`) και το κάνει πάνελ Glass, με το `providers` να ονομάζει ποια συσκευή είναι κάθε πάροχος tags ([Εισαγωγή Perspective](/el/iot/perspective-import/)). Ρωτά πρώτα με τον ίδιο τρόπο: το `dryRun` είναι true εκτός αν πείτε false, και η αναφορά απαριθμεί κάθε προβολή, στοιχείο και χειριστή που δεν πέρασε, και κάθε tag που λείπει. Μια πραγματική εισαγωγή χρειάζεται `dryRun` false, έναν λόγο και τον διακόπτη εγγραφής του MCP.

### Αναγνώσεις και δοκιμαστικές εκτελέσεις

Ένας πράκτορας που μπορεί να αλλάξει μια οθόνη Glass, έναν broker ή έναν κόμβο του δέντρου εξοπλισμού πρέπει πρώτα να διαβάσει τι υπάρχει. Γι' αυτό κάθε αντικείμενο που αλλάζει ένα εργαλείο παραπάνω έχει εδώ μια ανάγνωση, και οι δοκιμαστικές εκτελέσεις των επεξεργαστών είναι επίσης εργαλεία. Το καθένα είναι μία διαδρομή που τρέχει μέσα από τον δικό της handler με το δικαίωμα ανάγνωσης που ζητά η διαδρομή. Μια ανάγνωση απαντά χωρίς λόγο και χωρίς τον διακόπτη εγγραφής, και ένας καλών που ο ρόλος εγγραφής αφήνει έξω μπορεί παρ' όλα αυτά να τα κάνει, επειδή φέρουν δικαίωμα ανάγνωσης και τίποτα παραπάνω. Οι τρεις δοκιμαστικές εκτελέσεις (`validate_automation`, `validate_script` και `browse_device`) δεν αλλάζουν τίποτα· οι δύο που ελέγχουν ένα σώμα φέρουν το δικαίωμα εγγραφής που ζητά η διαδρομή τους, οπότε μένουν πίσω από τον ρόλο εγγραφής.

| Εργαλείο | Διαδρομή | Άδεια |
|---|---|---|
| `list_alarm_definitions` | `GET /api/alarms` | `alarms.read` |
| `list_composite_entities` | `GET /api/entities/composites` | `entities.read` |
| `list_energy_meters` | `GET /api/energy/meters` | `energy.read` |
| `list_protocol_definitions` | `GET /api/protocols/defs` | `protocols.read` |
| `get_protocol_definition` | `GET /api/protocols/defs/{id}` | `protocols.read` |
| `check_protocol_definition` | `POST /api/protocols/defs/check` | `protocols.read` |
| `get_energy_meter` | `GET /api/energy/meters/{id}` | `energy.read` |
| `get_energy_summary` | `GET /api/energy/summary/{period}` | `energy.read` |
| `get_energy_series` | `GET /api/energy/series/{meter}/{period}/{step}` | `energy.read` |
| `get_home_energy` | `GET /api/energy/home/{period}` | `energy.read` |
| `list_cameras` | `GET /api/cameras` | `devices.read` |
| `list_camera_clips` | `GET /api/cameras/{id}/clips` | `devices.read` |
| `list_alarm_events` | `GET /api/alarms/events` | `alarms.read` |
| `screen_export` | `GET /api/dashboards/{id}/export` | `dashboards.read` |
| `list_dashboards` | `GET /api/dashboards` | `dashboards.read` |
| `get_dashboard` | `GET /api/dashboards/{id}` | `dashboards.read` |
| `get_board` | `GET /api/board` | `values.read` |
| `list_equipment` | `GET /api/equipment` | `equipment.read` |
| `get_equipment` | `GET /api/equipment/{id}` | `equipment.read` |
| `list_labels` | `GET /api/labels` | `equipment.read` |
| `get_label` | `GET /api/labels/{label_id}` | `equipment.read` |
| `list_discovered_devices` | `GET /api/discovery` | `devices.read` |
| `get_discovered_device` | `GET /api/discovery/{source}/{key}` | `devices.read` |
| `list_network_finds` | `GET /api/network-discovery` | `devices.read` |
| `get_network_find` | `GET /api/network-discovery/{key}` | `devices.read` |
| `list_integrations` | `GET /api/integrations` | `devices.read` |
| `list_mqtt_brokers` | `GET /api/mqtt/brokers` | `devices.read` |
| `get_blueprint` | `GET /api/blueprints/{id}` | `blueprints.read` |
| `get_script` | `GET /api/scripts/{id}` | `scripts.read` |
| `list_automation_runs` | `GET /api/runs` | `automations.read` |
| `list_script_runs` | `GET /api/scripts/{id}/runs` | `scripts.read` |
| `list_unifi_consoles` | `GET /api/unifi/consoles` | `devices.read` |
| `list_unifi_networks` | `GET /api/unifi/{id}/networks` | `devices.read` |
| `list_unifi_known_devices` | `GET /api/unifi/{id}/known` | `devices.read` |
| `get_device_network` | `GET /api/devices/{id}/network` | `devices.read` |
| `get_diagnostics` | `GET /api/diagnostics` | `status.read` |
| `list_writes` | `GET /api/writes` | `values.read` |
| `get_presence` | `GET /api/presence` | `presence.read` |
| `list_recipe_applications` | `GET /api/recipes/{id}/applications` | `recipes.read` |
| `browse_device` | `POST /api/devices/{id}/browse` | `devices.read` |
| `validate_automation` | `POST /api/automations/validate` | `automations.write` |
| `validate_script` | `POST /api/scripts/validate` | `scripts.write` |

### Διαχείριση

Οι λογαριασμοί χρηστών, οι ρυθμίσεις, τα αντίγραφα ασφαλείας, η πολιτική κλιμάκωσης, οι προορισμοί του historian, οι συνδέσεις του broker, ο στόλος των relays και οι προγραμματισμένες αναφορές ανήκουν στον διαχειριστή, και είναι κι αυτά εργαλεία: σαράντα τρία, με το ίδιο μοτίβο όπως τα υπόλοιπα. Το καθένα είναι μία διαδρομή που τρέχει από τον δικό της χειριστή με το δικαίωμα που ζητά αυτή η διαδρομή (`users.manage`, `settings.write`, `backup.run`, `fleet.restart`...), έναν λόγο για κάθε αλλαγή και τον πράκτορα στη γραμμή ελέγχου. Μια διαδρομή που αρνείται, αρνείται έναν πράκτορα με τα ίδια λόγια. Οι αναγνώσεις (τα εργαλεία `list_` και `get_`) δεν χρειάζονται λόγο ούτε διακόπτη εγγραφής, και χρειάζονται ακόμη τον ρόλο εγγραφής του καλούντος όταν έχει οριστεί, επειδή το δικαίωμα που φέρουν είναι του διαχειριστή. Τα εργαλεία στόλου και αναφορών υπάρχουν μόνο σε προϊόν που έχει τη λειτουργία.

Δύο πράγματα ανήκουν στις ίδιες τις διαδρομές και αξίζει να τα γνωρίζετε πριν βασιστείτε σε ένα εργαλείο:

- **Οι διακόπτες εγγραφής δεν έχουν διαδρομή.** Τα `safety.allowWrites` και `safety.allowMcpWrites` ανήκουν στην εγκατάσταση (`HOTLOOP_ALLOW_WRITES`, `HOTLOOP_ALLOW_MCP_WRITES`), και το `PUT /api/settings` τα απορρίπτει ως ορισμένα από την εγκατάσταση. Έτσι το `save_settings` αλλάζει ό,τι μπορεί να αλλάξει η οθόνη Ρυθμίσεων και απαντά αυτή την άρνηση για τους διακόπτες, με αυτά τα λόγια. Ένας πράκτορας δεν μπορεί να ενεργοποιήσει τον διακόπτη από τον οποίο περιμένουν οι δικές του εγγραφές.
- **Ο κωδικός ενός χρήστη περνά μέσα από την κλήση.** Τα `create_user`, `reset_user_password` και τα εργαλεία PIN δέχονται ένα μυστικό στα ορίσματά τους, όπως το API. Η γραμμή ελέγχου κατονομάζει την αλλαγή και τον λόγο και ποτέ το μυστικό.

**Λογαριασμοί χρηστών**

| Εργαλείο | Διαδρομή | Άδεια |
|---|---|---|
| `list_users` | `GET /api/users` | `users.manage` |
| `create_user` | `POST /api/users` | `users.manage` |
| `update_user` | `PUT /api/users/{username}` | `users.manage` |
| `delete_user` | `DELETE /api/users/{username}` | `users.manage` |
| `reset_user_password` | `POST /api/users/{username}/password` | `users.manage` |
| `unlock_user` | `DELETE /api/users/{username}/lockout` | `users.manage` |
| `set_user_pin` | `PUT /api/users/{username}/pin` | `users.manage` |
| `clear_user_pin` | `DELETE /api/users/{username}/pin` | `users.manage` |
| `list_opcua_certificates` | `GET /api/opcua/certificates` | `users.manage` |
| `list_user_certificates` | `GET /api/users/{username}/certificates` | `users.manage` |
| `add_user_certificate` | `POST /api/users/{username}/certificates` | `users.manage` |
| `revoke_user_certificate` | `POST /api/users/{username}/certificates/{thumbprint}/revoke` | `users.manage` |
| `delete_user_certificate` | `DELETE /api/users/{username}/certificates/{thumbprint}` | `users.manage` |

**Ρυθμίσεις, αντίγραφα ασφαλείας, ειδοποιήσεις**

| Εργαλείο | Διαδρομή | Άδεια |
|---|---|---|
| `get_settings` | `GET /api/settings` | `settings.read` |
| `save_settings` | `PUT /api/settings` | `settings.write` |
| `list_backups` | `GET /api/backup` | `backup.read` |
| `run_backup` | `POST /api/backup` | `backup.run` |
| `restore_backup` | `POST /api/backup/{name}/restore` | `backup.restore` |
| `get_escalation` | `GET /api/notify/escalation` | `notify.escalation` |
| `save_escalation` | `PUT /api/notify/escalation` | `notify.escalation` |
| `send_test_notification` | `POST /api/notify/test` | `notify.test` |

**Στόχοι historian και συνδέσεις broker**

| Εργαλείο | Διαδρομή | Άδεια |
|---|---|---|
| `list_historian_targets` | `GET /api/historian/targets` | `settings.read` |
| `create_historian_target` | `POST /api/historian/targets` | `settings.write` |
| `update_historian_target` | `PUT /api/historian/targets/{id}` | `settings.write` |
| `delete_historian_target` | `DELETE /api/historian/targets/{id}` | `settings.write` |

Τα εργαλεία δημιουργίας και ενημέρωσης δέχονται το ίδιο σώμα με τη φόρμα, οπότε οι ρυθμίσεις Kerberos, OAuth, πιστοποιητικού πελάτη και registry σχημάτων ενός προορισμού Kafka ορίζονται με τον ίδιο τρόπο μέσω MCP: στο `options` (`sasl`, `kerberosRealm`, `kerberosKdc`, `oauthTokenUrl`, `clientCert`, `registryUrl`, `registryFormat` και τα υπόλοιπα) και στο `secrets` (`clientKey`, `keytab`, `oauthSecret`, `registryPassword`), που γράφονται και δεν διαβάζονται ποτέ πίσω: το `list_historian_targets` λέει ποια είναι αποθηκευμένα στο `secretsSet`. Δείτε [Προορισμοί ιστορικού](/el/iot/historian-targets/#σύνδεση).
| `list_broker_logins` | `GET /api/broker/logins` | `users.manage` |
| `create_broker_login` | `POST /api/broker/logins` | `users.manage` |
| `update_broker_login` | `PUT /api/broker/logins/{name}` | `users.manage` |
| `delete_broker_login` | `DELETE /api/broker/logins/{name}` | `users.manage` |

**Ο στόλος των relays (Gateway)**

| Εργαλείο | Διαδρομή | Άδεια |
|---|---|---|
| `list_fleet` | `GET /api/fleet` | `fleet.read` |
| `register_relay` | `POST /api/fleet` | `fleet.write` |
| `delete_relay` | `DELETE /api/fleet/{id}` | `fleet.write` |
| `rebirth_relay` | `POST /api/fleet/{id}/rebirth` | `fleet.rebirth` |
| `restart_relay` | `POST /api/fleet/{id}/restart` | `fleet.restart` |
| `update_relay` | `POST /api/fleet/{id}/update` | `fleet.update` |
| `set_relay_config` | `POST /api/fleet/{id}/config` | `fleet.config` |
| `clear_relay_config` | `DELETE /api/fleet/{id}/config` | `fleet.config` |

**Προγραμματισμένες αναφορές (Gateway)**

| Εργαλείο | Διαδρομή | Άδεια |
|---|---|---|
| `list_reports` | `GET /api/reports` | `reports.read` |
| `get_report` | `GET /api/reports/{id}` | `reports.read` |
| `create_report` | `POST /api/reports` | `reports.write` |
| `update_report` | `PUT /api/reports/{id}` | `reports.write` |
| `delete_report` | `DELETE /api/reports/{id}` | `reports.write` |
| `run_report` | `POST /api/reports/{id}/run` | `reports.run` |

## Πόροι

| URI | Περιεχόμενο |
|---|---|
| `iiot://devices` | το δέντρο συσκευών με tags, ως JSON |
| `iiot://tags` | ο κατάλογος tags με τρέχουσες τιμές |
| `iiot://alarms` | ορισμοί συναγερμών, ζωντανή κατάσταση και μια αναφορά καταστάσεων |
| `iiot://protocols` | υποστηριζόμενα πρωτόκολλα, από τους ενσωματωμένους drivers |

Οι πόροι υπάρχουν ώστε ένας πελάτης να τραβά ολόκληρο τον χώρο ονομάτων με μία ανάγνωση αντί να τον ανακαλύπτει μία κλήση εργαλείου τη φορά.

## Τι δεν θα κάνουν τα εργαλεία

Τα εργαλεία γράφτηκαν ώστε ένα μοντέλο να μην μπορεί να στρογγυλέψει την αβεβαιότητα κατά λάθος.

**Ένα tag χωρίς ανάγνωση δεν είναι tag που διαβάζει μηδέν.** Το `read_tag` λέει `no reading has been taken for this tag yet`, ή `this tag is not configured` αν δεν υπάρχει. Κανένα δεν επιστρέφει τιμή.

**Η κακή ποιότητα δηλώνεται, δεν υπονοείται.** Οι αναγνώσεις επιστρέφουν ως `[quality: bad (the value is NOT known; do not treat it as a measurement)]`. Οι οδηγίες του διακομιστή το επαναλαμβάνουν. Μη μεσοσταθμίζετε κακές αναγνώσεις και μην αναφέρετε μία ως μέτρηση.

**Το `describe_protocol` δεν μπορεί να πει ψέματα.** Η διαθεσιμότητα προέρχεται από τους drivers που έχουν μεταγλωττιστεί στο εκτελέσιμο, οπότε το εργαλείο δεν μπορεί να ισχυριστεί πρωτόκολλο που το gateway δεν έχει.

**Μια άρνηση είναι απάντηση, όχι αστοχία μεταφοράς.** Μια απορριφθείσα εγγραφή επιστρέφει ως αποτέλεσμα εργαλείου με `isError`, που σημαίνει ότι η κλήση ήταν σωστά σχηματισμένη και απορρίφθηκε σκόπιμα. Δεν είναι σφάλμα πρωτοκόλλου που πρέπει να επαναληφθεί.

## Εγγραφή

Το MCP διαβάζει και γράφει: διατάζει εξοπλισμό, και αλλάζει διαμόρφωση ([παραπάνω](#αλλαγή-διαμόρφωσης)). Το `write_tag` κινεί πραγματικό εξοπλισμό, οπότε τα ίδια πράγματα στέκονται ανάμεσα σε μια κλήση εργαλείου και μια μηχανή που στέκονται ανάμεσα στο κλικ ενός χειριστή και μιας:

1. Το `HOTLOOP_ALLOW_WRITES`, ο γενικός διακόπτης για ολόκληρη την εγκατάσταση, πρέπει να είναι ενεργό. Με αυτό απενεργοποιημένο τίποτα δεν γράφει: ούτε το UI, ούτε το API, ούτε ένας πράκτορας.
2. Το tag πρέπει να είναι σημειωμένο εγγράψιμο. Τα tags είναι μόνο για ανάγνωση μέχρι κάποιος να πει διαφορετικά, ένα ένα.
3. Η τιμή πρέπει να είναι εντός του διαμορφωμένου εύρους του tag. **Απορρίπτεται, δεν περιορίζεται**: το να σταλεί 400 όταν κάποιος ζήτησε 500 είναι να γίνεται αθόρυβα κάτι διαφορετικό από ό,τι ζητήθηκε.

Ένας **λόγος απαιτείται** και καταγράφεται δίπλα στην εγγραφή. Μια γραμμή ελέγχου που κανείς δεν μπορεί να ερμηνεύσει έξι μήνες μετά είναι ελάχιστα καλύτερη από καμία.

Το `call_service` παίρνει ακριβώς τα ίδια τρία, επειδή δεν είναι παρά εγγραφές μέσα από την ίδια πύλη, και μετά οι δικοί της έλεγχοι της οντότητας από πάνω (το βήμα και το στενότερο εύρος ενός αριθμού, το pattern ενός κειμένου, η οντότητα να μην είναι απενεργοποιημένη). Μια άρνηση σε οποιονδήποτε από αυτούς καταγράφεται απέναντι στην οντότητα όπως και στο tag. Η γραμμή έχει πηγή `mcp`, τον client με όνομα, το entity_id, την υπηρεσία και το call id. Είναι η ίδια γραμμή που αφήνει ένα απορριφθέν `write_tag`, συν την οντότητα. Μια κλήση χωρίς λόγο απορρίπτεται πριν επιχειρηθεί οτιδήποτε, όπως το `write_tag`.

Το `trigger_automation` ελέγχεται πανομοιότυπα, επειδή οι ενέργειες ενός κανόνα μπορούν να διατάξουν εξοπλισμό· αλλιώς θα ήταν τρόπος να παρακαμφθούν οι έλεγχοι που συναντά το `write_tag`.

```
> write_tag tag=press-01/Zone1_Temp value=99 reason="testing"
write refused: press-01/Zone1_Temp: this tag is not marked writable
```

Όταν οι εγγραφές είναι απενεργοποιημένες, οι οδηγίες του διακομιστή το λένε εξαρχής, ώστε ένας πράκτορας να μη χάσει γύρο ανακαλύπτοντάς το.

## Κλήσεις προς τα έξω

Η ενέργεια `mcp_call` μιας αυτοματοποίησης καλεί ένα εργαλείο σε άλλον διακομιστή MCP. Διαμορφώστε τους διακομιστές στο chart:

```yaml
mcp:
  outboundServers:
    - name: maintenance
      url: http://maintenance-mcp.default.svc.cluster.local:8080/mcp
      existingSecret: maintenance-mcp-token
      secretKey: token
```

Οι συνεδρίες συγκεντρώνονται σε pool και επαναχρησιμοποιούνται· η σύνδεση σε κάθε κλήση θα σήμαινε χειραψία, initialize και λίστα εργαλείων κάθε φορά που ενεργοποιείται ένας κανόνας. Μια συνεδρία που πέθανε επανασυνδέεται στην επόμενη κλήση και όχι με χρονιστή, επειδή η επόμενη κλήση είναι η πρώτη στιγμή που ενδιαφέρει κάποιον. Ένας διαμορφωμένος διακομιστής που είναι εκτός δεν σταματά την παρακολούθηση του εργοστασίου, τίποτα δεν καλείται μέχρι να το χρειαστεί ένας κανόνας.

Η οθόνη MCP δείχνει κάθε διαμορφωμένο διακομιστή, αν είναι συνδεδεμένος και τα εργαλεία που διαφημίζει.

## Ομοσπονδία τοποθεσιών

Ένα gateway ανά εργοστάσιο είναι ο τρόπος που προορίζεται να τρέχει. Κάθε τοποθεσία κρατά τη δική της βάση δεδομένων, τον δικό της πίνακα και το δικό της όνομα, και καμία δεν εξαρτάται από το να μένει ενεργός ένας σύνδεσμος προς κάπου αλλού, ένα εργοστάσιο δεν παύει να παρακολουθείται επειδή έπεσε το WAN.

Το να τις βλέπετε όλες μαζί χρησιμοποιεί το πρωτόκολλο που οι τοποθεσίες ήδη μιλούν. Διαμορφώστε ένα gateway στο cloud με τις τοποθεσίες ως εξερχόμενους διακομιστές MCP, ακριβώς όπως για την ενέργεια `mcp_call`:

```
HOTLOOP_MCP_SERVER_1_NAME=akron
HOTLOOP_MCP_SERVER_1_URL=https://akron.example/mcp
HOTLOOP_MCP_SERVER_1_TOKEN=…
HOTLOOP_MCP_SERVER_2_NAME=ashtabula
HOTLOOP_MCP_SERVER_2_URL=https://ashtabula.example/mcp
HOTLOOP_MCP_SERVER_2_TOKEN=…
```

Η οθόνη Τοποθεσίες καλεί τότε το `get_plant_status` σε καθεμία παράλληλα και συγκεντρώνει τις απαντήσεις. Δεν υπάρχει τίποτα να εγκατασταθεί σε μια τοποθεσία για να εμφανιστεί, καμία τοποθεσία δεν χρειάζεται να ξέρει ότι ομοσπονδοποιείται, και τίποτα δεν συνδέεται προς τα μέσα σε δίκτυο εργοστασίου.

Δύο συμπεριφορές είναι σκόπιμες και αξίζει να βασιστείτε σε αυτές:

- Ένας χώρος που δεν απαντά εμφανίζεται ως **μη προσβάσιμος, με τον λόγο**, και αφήνεται έξω από τη σύνοψη. Το να μετρά μια οθόνη ως μηδέν συναγερμούς ένα εργοστάσιο που δεν μπορεί να προσεγγίσει είναι το χειρότερο λάθος που μπορεί να κάνει.
- Οι αριθμοί που ανέφερε τελευταία μια τοποθεσία δεν εμφανίζονται ποτέ. Φαίνονται τρέχοντες και δεν είναι.

Κάθε τοποθεσία παίρνει τη δική της σύντομη προθεσμία, ώστε ένα εργοστάσιο σε νεκρό σύνδεσμο να μην μπορεί να καθυστερήσει όσα είναι ενεργά.

## Τι αξίζει να πείτε σε έναν πράκτορα

Οι ίδιες οι οδηγίες του διακομιστή το καλύπτουν, αλλά για όποιον γράφει ένα prompt γύρω από αυτό:

- Οι καταστάσεις συναγερμών ακολουθούν το ISA-18.2. Το `rtn-unack` σημαίνει συναγερμό που επανήλθε από μόνος του πριν τον δει κανείς, αξίζει ακόμη να αναφερθεί, και είναι η κατάσταση που αποδεικνύει ότι η επιβεβαίωση και η επαναφορά στο φυσιολογικό είναι ανεξάρτητες.
- `query_history` με κάδους, όχι ακατέργαστο, για οτιδήποτε μεγαλύτερο από λίγα λεπτά. Μια μέρα δεδομένων ανά δευτερόλεπτο είναι 86.400 σημεία ανά tag. Οι κάδοι ακολουθούν την Ποιότητα ανάγνωσης: οι κακές και αβέβαιες αναγνώσεις μετριούνται στο `badReadings`, δεν μπαίνουν ποτέ στον μέσο όρο, και ένας κάδος χωρίς τίποτα καλό έχει μηδενικό μέσο όρο.
- Το `recent_events` είναι ο τρόπος να ανασυνθέσετε ένα περιστατικό: συνδέσεις συσκευών, εγγραφές, μεταβάσεις συναγερμών, εκτελέσεις αυτοματοποιήσεων και αλλαγές διαμόρφωσης, με σειρά, καθεμία με τον ενεργούντα που την προκάλεσε.
