---
title: "Rilevamento di rete"
description: "HotLoop ascolta con mDNS, SSDP e DHCP e mostra cosa c'è sulla rete dello stabilimento, e non invia nulla a meno che indichiate una rete da sondare."
---

Un dispositivo che qualcuno ha collegato e dimenticato è quello che ti morde alle tre di notte. HotLoop ascolta la rete dello stabilimento e ti dice cosa c'è:

* Il nodo ESPHome nel cortile.
* Lo Shelly sul compressore.
* Il server OPC UA della linea 3.
* Il box UPnP che nessuno ricorda.
* La cosa che ha appena chiesto un indirizzo.

Ognuno compare in Dispositivi, Discovered, sotto i dispositivi che si sono annunciati via MQTT ([Scoperta MQTT](/it/iot/mqtt-discovery/)), con ciò che è e come HotLoop gli parla.

Poi decide una persona. Nulla di ciò che si sente sulla rete viene mai aggiunto da solo, e nulla viene mai armato.

## Ascolta, non scansionare: HotLoop non invia nulla finché non elenchi una rete

Su una rete OT si legge, non si scansiona. Una scansione delle porte ha già messo a terra più di un PLC che ha risposto a un pacchetto che non si aspettava. «È solo scoperta» non consola nessuno alle tre di notte. Per impostazione predefinita HotLoop non invia quindi proprio nulla:

* **mDNS** (attivo): i dispositivi annunciano i loro servizi all'avvio. Ogni risposta alla domanda di qualcuno viene inviata in multicast a tutto il segmento. Un telefono che apre un'app o un portatile che cerca una stampante fa la domanda, e HotLoop sente di passaggio.
* **SSDP** (attivo): i dispositivi UPnP inviano in multicast `NOTIFY ssdp:alive` quando si uniscono e ogni pochi minuti dopo. HotLoop sente anche questi di passaggio.
* **DHCP** (disattivo, vedi sotto): un dispositivo che si unisce alla rete trasmette in broadcast una richiesta di indirizzo. La richiesta porta il suo MAC e di solito il suo nome.

Chiedere significa **sondare**. L'installazione lo attiva rete per rete, e un pulsante non lo fa mai:

| Variabile | Predefinito | <span class="sr-only">Dettagli</span> |
|---|---|---|
| `HOTLOOP_NETDISC_MDNS` | `true` | ascolta mDNS |
| `HOTLOOP_NETDISC_SSDP` | `true` | ascolta SSDP |
| `HOTLOOP_NETDISC_DHCP` | `false` | ascolta le richieste DHCP su UDP 67 |
| `HOTLOOP_NETDISC_PROBE_NETWORKS` | vuoto | le reti su cui il sondaggio è attivo, come CIDR: `10.20.0.0/24,192.168.7.0/24` |
| `HOTLOOP_NETDISC_PROBE_INTERVAL` | `15m` | ogni quanto gira un sondaggio lì |

Su una rete elencata, un sondaggio fa quattro cose:

* Invia una domanda mDNS per ogni tipo di servizio, compresi i tipi a cui HotLoop sa dare un nome.
* Chiede di nuovo per ogni tipo comparso.
* Invia un solo `M-SEARCH` SSDP.
* Legge da ogni dispositivo UPnP la sua descrizione (nome, produttore e modello).

Su ogni altra rete non invia nulla, e il pulsante Sonda ora viene rifiutato dove nulla è elencato. Elenca le reti che intendi. Una /8 sono 16 milioni di indirizzi, e HotLoop farà le sue domande su di essa se glielo dici.

## Con cosa sa parlare

| Sentito | È | Accettandolo |
|---|---|---|
| mDNS `_opcua-tcp._tcp` | un server OPC UA (OPC 10000-12 Allegato C: l'endpoint è l'indirizzo e la porta dell'SRV più il `path` del TXT) | crea un dispositivo OPC UA a quell'endpoint, anonimo e non protetto all'inizio, senza tag. Sfogliatelo con Discover tags e impostate la sua sicurezza prima che porti qualcosa che conta |
| mDNS `_shelly._tcp`, o `_http._tcp` con `gen` | uno Shelly, Gen2 o successivo (il suo TXT `gen`, `app` e `ver`) | crea un dispositivo HTTP che legge `http://<it>/rpc/Shelly.GetStatus`, la chiamata di stato propria di Shelly, in sola lettura, senza tag. Discover tags elenca ogni valore. Uno Shelly con il login attivo richiede l'autenticazione digest, che il driver HTTP non gestisce |
| mDNS `_esphomelib._tcp` | un nodo ESPHome (il suo TXT: `friendly_name`, `version`, `mac`, `platform`, `board`, `network`) | lo registra come noto e non crea nulla. HotLoop legge ESPHome via MQTT: date al nodo un blocco `mqtt:` che punta al broker di HotLoop e si annuncia da solo, e la scheda lo dice (abbinato per MAC) |
| mDNS `_mqtt._tcp` | un broker MQTT | lo registra. Aggiungetelo in Settings, MQTT per sentire cosa si annuncia su di esso |
| mDNS `_http._tcp`, qualsiasi altra cosa | una pagina web, o un servizio per cui HotLoop non ha parole | lo registra |
| SSDP | un dispositivo UPnP, per il suo uuid: tipi di dispositivo, `SERVER` e, con il sondaggio attivo, la sua descrizione | lo registra |
| DHCP | un dispositivo che chiede un indirizzo: MAC, nome host, classe del fornitore | lo registra |
| una ricerca UDP sulla 48899 (sondaggio attivo) | un server seriale: un USR IoT USR-W610 (parola chiave `www.usr.cn`, che risponde con IP, MAC, MID e versione, dalla Search in LAN del manuale dell'USR-W610) o un modulo Hi-Flying come l'Elfin EW11 (`HF-A11ASSISTHREAD`, che risponde `ip,mac,model`, come lo usa la discovery di altri progetti) | lo registra e non crea alcun dispositivo: HotLoop non può sapere che cosa è collegato alla linea seriale dell'adattatore. La scheda dice come aggiungere il dispositivo (protocollo `serialdef`, indirizzo `tcp://` o `rfc2217://` e definizione dell'apparecchiatura, vedi [Dispositivi seriali e a testo](/it/iot/serial-protocols/)) |

«Registrarlo» vale comunque un clic. Su una rete di stabilimento ogni box dovrebbe essere noto a qualcuno. Un rilevamento accettato è una decisione con un nome e un'ora, e la prossima cosa sconosciuta salta all'occhio.

Una scheda dice quando due rilevamenti sono lo stesso box: per esempio il MAC mDNS di un nodo ESPHome e il suo annuncio MQTT, o una richiesta DHCP e un host mDNS allo stesso indirizzo.

Accettare non arma nulla. Un dispositivo creato dall'accettazione non ha tag finché qualcuno non li sceglie. Ogni punto che porta è di sola lettura finché qualcuno non lo arma nell'editor dei tag, e l'armamento passa dagli stessi Safe writes di tutto il resto. L'indirizzo nella proposta viene dall'annuncio del dispositivo stesso: la finestra di accettazione lo mostra, così puoi verificare che sia il box che pensi.

**Ignora** nasconde un rilevamento e lo tiene nascosto quando viene risentito. **Non ignorare più** lo riporta.

## Ogni pacchetto è inaffidabile, quindi ogni stringa viene ripulita

Chiunque possa mettere un pacchetto sul segmento può dichiararsi qualsiasi cosa. HotLoop tratta quindi tutto come inaffidabile:

* Ogni stringa viene tagliata e privata dei caratteri di controllo. La schermata la mette nella pagina come testo, mai come HTML.
* Una descrizione UPnP viene letta solo dall'indirizzo da cui è venuto l'annuncio, solo su una rete di sondaggio, mai attraverso un reindirizzamento e mai oltre 64 KiB. Un `NOTIFY` falsificato che punta `LOCATION` alla pagina web di un PLC, o a HotLoop stesso, non provoca alcun recupero.
* Ogni listener accetta 500 datagrammi al secondo e scarta e conta il resto.
* Il registro contiene 1.024 rilevamenti. I nuovi oltre questo numero vengono scartati e contati finché qualcuno non ne tratta qualcuno, e la schermata lo dice.
* Una domanda sul filo è la domanda di qualcuno, non un annuncio. Le risposte note che porta sono le convinzioni di chi chiede, e non se ne fa nulla.

## HotLoop deve stare sul segmento dello stabilimento per sentire qualcosa

Multicast e broadcast non attraversano un router, un NAT né una rete di container. HotLoop sente il segmento su cui si trova, e nient'altro:

* **Un box sulla rete dello stabilimento** (il binario, o Podman con `--network host`) sente tutto.
* **Kubernetes con una rete di pod** non sente nulla dello stabilimento. La schermata Discovered mostra le interfacce su cui è in ascolto, ed è così che lo scopri. Dai al pod `hostNetwork: true`, o una seconda interfaccia sul segmento dello stabilimento, e sente lo stabilimento. La seconda interfaccia è Multus con macvlan. Il chart non fa nessuna delle due cose per te: mettere un pod sulla rete dell'host è una decisione sul nodo e non un valore predefinito.

mDNS (5353) e SSDP (1900) sono porte ordinarie sopra 1024, quindi non richiedono privilegi. HotLoop le condivide con ciò che le tiene già, compreso un avahi-daemon sull'host.

## Il DHCP richiede due cose che un container non ha per impostazione predefinita

L'ascolto DHCP è fattibile, ed è disattivato per impostazione predefinita perché richiede due cose:

1. **Le trasmissioni dello stabilimento.** Una richiesta DHCP va a 255.255.255.255, quindi HotLoop deve essere sul segmento. Significa rete host o un'interfaccia su di esso, come sopra.
2. **La porta UDP 67**, che è sotto 1024. L'immagine di HotLoop gira con uid 65532. Dai al binario `CAP_NET_BIND_SERVICE` con `setcap cap_net_bind_service=+ep /hotloop`, oppure imposta il `net.ipv4.ip_unprivileged_port_start` dell'host a 67 o meno. In Kubernetes, aggiungere `NET_BIND_SERVICE` alle capability di un container non root non lo rende efficace da solo: lo fa la capability sul file o il sysctl.

HotLoop non ha mai bisogno di un socket raw né di un container privilegiato. Un normale socket UDP sulla porta 67 riceve le trasmissioni. Non risponde mai, non offre mai un indirizzo e non invia mai un byte. Condivide la porta: un server DHCP sullo stesso host che la condivide a sua volta continua a funzionare. Un server che tiene la porta per sé fa fallire il listener di HotLoop; la schermata dice perché, e il server non viene toccato.

L'ascolto DHCP non vede i rinnovi, che vanno in unicast al server. HotLoop sente un dispositivo quando si unisce, non ogni ora dopo.

## Più repliche condividono un solo listener

Solo la replica che tiene il lock di scoperta di rete ascolta e sonda. Le altre riprovano ogni 30 secondi, così una subentra se chi lo tiene sparisce. Due che sondano farebbero ogni domanda due volte a ogni dispositivo.

## I backup conservano chi ha accettato o ignorato cosa

`net_finds` e `net_finds_adapters` sono in ogni backup, e i server seriali hanno una tabella propria. Entrambe contengono ciò che è stato sentito, e chi ha accettato o ignorato cosa. Le decisioni sono la parte che la rete non dice mai più.

## La scoperta è girata su reti reali contro annunciatori reali

La scoperta è girata su reti reali contro annunciatori reali: nodi ESPHome, Shelly e OPC UA, un server multimediale UPnP e client DHCP. È girata anche su bare metal, il 2026-11-17.
