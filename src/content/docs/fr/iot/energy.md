---
title: "Énergie"
description: "Compteurs par tranches de 15 minutes, un tarif qui chiffre chaque tranche à sa création, une pénalité de puissance, les équipes, le coût par unité."
---

Une facture d'énergie qui arrive avec un mois de retard ne vous dit rien sur l'équipe qui l'a causée. HotLoop compte les kilowattheures, le gaz, l'eau et l'air comprimé à mesure qu'ils sont utilisés, les chiffre, et divise par ce que la ligne a produit : vous voyez le coût d'une unité sur un seul écran. Il n'exige ni nouveau matériel ni nouveau protocole. Un compteur est un tag que HotLoop lit déjà, et ceci est la comptabilité posée dessus : ce que le tag a compté, conservé dans la base de données et chiffré.

## Un compteur transforme un tag en quantité utilisée

Un compteur lit un tag comme une quantité utilisée, selon l'un de deux modes.

| Mode | Le tag est | Ce qui a été consommé est |
|---|---|---|
| `counter` | un comptage cumulé : un registre de kWh, un totalisateur de gaz, les impulsions d'un compteur d'eau | de combien il a avancé, multiplié par le `factor` du compteur |
| `power` | un débit : les kW consommés maintenant, en `W`, `kW` ou `MW` | la moyenne de deux mesures sur le temps qui les sépare |

`factor` est ce que vaut un pas d'un compteur dans l'unité du compteur. `0.001` transforme un registre en Wh en kWh, et `0.01` veut dire qu'une impulsion vaut un centième de mètre cube. Omis, il vaut 1. Un compteur de puissance ne prend pas de facteur, parce que son `power_unit` et son `unit` (`Wh`, `kWh` ou `MWh`) disent comment convertir.

| Genre | Pour | Unité habituelle |
|---|---|---|
| `electricity` | kWh | kWh |
| `gas` | gaz | m³ |
| `water` | eau | m³ |
| `air` | air comprimé | m³ |
| `heat` | vapeur, eau chaude, chaleur | kWh |
| `production` | unités produites | unités |

Un compteur `production` compte ce que la ligne a produit. Il n'a pas de tarif, et le coût d'une unité est divisé par lui.

Créez-en un sur l'écran Énergie (Nouveau compteur) ou avec `POST /api/energy/meters` (voir [L'API HTTP](/fr/iot/api/#énergie)). Seul un admin crée, change ou retire un compteur (`energy.write`), et tout le monde lit (`energy.read`). Le tag doit exister et être un nombre. Si le tag est supprimé plus tard, le compteur dit qu'il attend, et il retrouve le tag quand celui-ci est recréé.

## Une maison : solaire, une batterie et chaque appareil

Un compteur d'électricité a un `role`. Omis, c'est le réseau : ce que la maison tire et paie, avec un tarif. Les quatre autres se lisent à côté et comptent de la même façon, sans tarif, si bien que rien n'est compté deux fois.

| `role` | Le compteur lit | Libellé dans Home |
|---|---|---|
| `grid` (la valeur par défaut) | ce que la maison tire du réseau | Du réseau |
| `solar` | ce que les panneaux ont produit | Production solaire |
| `battery_charge` | ce qui est entré dans la batterie | Vers la batterie |
| `battery_discharge` | ce qui est sorti de la batterie | Depuis la batterie |
| `device` | ce qu'un appareil a consommé (donnez au compteur son nom) | Ce que chaque appareil a consommé |

Un rôle autre que `grid` ne vaut que pour `electricity` et n'a pas de tarif. La facture, le coût par unité produite et la prime de puissance restent donc ceux du réseau. Les capteurs des compteurs portent l'icône du rôle. `sensor.<meter>_today` est ce que montrent les écrans Home.

`GET /api/energy/home/{period}` (ou `?period=`, ou `?from=&to=`) répond dans les mots d'une maison. Tout est en kilowattheures quelle que soit l'unité que garde chaque compteur, avec `grid_kwh` et `grid_costs`, et `solar_kwh` et `battery` seulement quand la maison a un compteur pour eux. La batterie a `charged_kwh`, `discharged_kwh` et `net_kwh`. Elle a aussi `devices`, celui qui a le plus consommé en premier. L'outil MCP est `get_home_energy`. L'écran Énergie montre les mêmes tuiles. La carte d'un compteur solaire, de batterie ou d'appareil dit ce qu'il est. Le [pack maison](/fr/iot/home-pack/) construit un écran Énergie de la maison à partir des compteurs.

## Comment il compte : un redémarrage ne perd rien et rien n'est compté deux fois

Toutes les dix secondes, le moteur lit le tag de chaque compteur dans le même cache que lit chaque écran, et calcule ce qu'ajoute chaque nouvelle lecture. Ce qu'il ajoute va dans des tranches de 15 minutes dans la base de données, dans la même transaction que la dernière lecture du compteur : un redémarrage ne perd donc rien et ne compte rien deux fois.

* **Un compteur** ajoute de combien il a bougé depuis la dernière lecture. Le mouvement est réparti sur le temps entre les deux lectures, en proportion du temps dans chaque tranche.
* **Un compteur qui recule** a été remis à zéro ou remplacé. Rien ne dit combien a été utilisé : rien n'est donc ajouté. La nouvelle valeur est le nouveau point de départ, et le compteur compte la remise à zéro (`status.resets`).
* **Un compteur qui a continué de compter pendant que HotLoop était éteint.** Le mouvement est réel : tout est donc conservé et réparti uniformément sur l'intervalle. Chaque tranche touchée est marquée **estimée**. Un intervalle est plus de dix minutes entre deux lectures.
* **Une puissance** est la moyenne de deux lectures sur le temps qui les sépare. Pour un intervalle de plus de dix minutes, il n'y a rien, parce que le compteur n'invente pas une puissance pour un temps que personne n'a lu. L'intervalle est compté (`status.gap_seconds`). Chaque tranche dit combien de ses 900 secondes sont lues en retour (`covered_seconds`), et l'écran dit « Lu pour 63 % de la période » quand un compteur de puissance n'a pas été lu pendant une partie de celle-ci. Une lecture de puissance qui n'a rien consommé couvre quand même son temps.
* **Une lecture mauvaise** (la qualité du tag n'est pas bonne) n'ajoute rien, et le compteur le dit sur sa carte avec la raison. Un compteur qui n'était pas lu et revient compte ce qu'il a bougé entre-temps, comme un intervalle.
* **Une lecture qui n'a pas pu être stockée** est recalculée au tic suivant à partir du même point de départ.

## Ce que cela coûte : un tarif chiffre chaque tranche à sa création

Un tarif chiffre chaque tranche à sa création. Il a un `price` fixe par unité et, facultativement, des `bands` pour un tarif horaire. Une plage est un `from` et un `to` sur un quart d'heure, dans l'horloge propre du site, où un `to` antérieur au `from` passe minuit. Elle a aussi les `days` où elle vaut (`mon` à `sun`, tous les jours si omis) et un `price`. La première plage qui vaut à l'instant l'emporte, et hors de toute plage le prix fixe vaut. Une tranche est chiffrée au milieu du temps que couvre chaque lecture.

Comme le coût est stocké avec la tranche, **un prix modifié plus tard ne change pas ce que le mois dernier a coûté.** Changer le tarif d'un compteur change ce qu'il compte à partir de là.

`currency` est un code ou un symbole. Les coûts en deux devises ne sont jamais additionnés : la synthèse a donc un coût pour chacune.

### Une pénalité de puissance pour le quart d'heure de pointe

Un compteur d'électricité en `Wh`, `kWh` ou `MWh` peut avoir un `demand_price` dans son tarif : ce que coûte un kilowatt du quart d'heure le plus chargé de l'usine. Sur une fenêtre, la puissance appelée d'une tranche est les kilowatts qu'elle a fait en moyenne : un quart d'heure qui a utilisé 25 kWh a fait en moyenne 100 kW. Sa pénalité est cela multiplié par le prix de puissance que le compteur avait à la création de la tranche. La pénalité de la fenêtre est la plus élevée d'entre elles, ce qui, pour un seul prix, est la pointe fois le prix. La synthèse donne à chacun de ces compteurs une `demand` avec la pointe en kW, son début et la pénalité. Elle met la pénalité dans le coût de la fenêtre et dans le coût d'une unité produite, et le `cost` propre du compteur reste ce que l'énergie a coûté.

Comme le prix de l'énergie, le prix de puissance est conservé avec chaque tranche à sa création (migration 0030). **Changer un prix de puissance change donc ce qui est compté à partir de ce moment et jamais le mois écoulé.** Les tranches créées avant que le compteur ait un prix de puissance n'en portent aucun : elles montrent une pointe et aucune pénalité.

Un fournisseur facture la puissance sur son mois de facturation : demandez donc `this_month` ou `last_month` pour voir la ligne de la facture. Une fenêtre plus courte donne la pénalité du quart d'heure le plus élevé qu'elle contient. Si le quart d'heure de pointe n'a pas été lu en entier (`peak_covered_seconds` sous 900), la pointe est sous-estimée, et l'écran le dit. Les capteurs `Today` ci-dessous ne comptent que l'énergie, parce qu'une pénalité de puissance est une ligne de la facture du mois et ne s'accumule pas toute la journée.

## Le coût d'une unité produite

Le coût d'une unité est le coût, sur une fenêtre, des compteurs chiffrés que vous choisissez, divisé par ce qu'un compteur de production a compté sur la même fenêtre. La synthèse en donne un pour chaque compteur de production et chaque devise. Quand rien n'a été produit, le coût par unité est `null` avec la `reason` `nothing_made`, et l'écran dit « Rien de produit ». Ce n'est pas une réponse : ce n'est ni zéro ni une division par zéro. Il en va de même quand des choses ont été produites et qu'aucun compteur chiffré n'a encore compté de consommation (`nothing_counted`, « Aucune énergie comptée »). Les compteurs sont lus l'un après l'autre : un registre qui n'a pas encore bougé n'est donc pas un produit gratuit. Un compteur qui a compté quelque chose à un prix nul compte quand même, et donne un coût nul.

`GET /api/energy/summary?period=today&meters=line2-electricity,line2-air&per=line2-parts` le calcule pour une ligne. `meters` nomme les compteurs dont le coût entre, et `per` nomme le compteur de production. Sans eux, la synthèse couvre chaque compteur chiffré sur chaque compteur de production.

## Fenêtres : le jour, la semaine, le mois et l'équipe propres à l'usine

`period` est `today`, `yesterday`, `this_week` (les semaines commencent le lundi), `last_week`, `this_month`, `last_month`, `last_7_days` ou `last_30_days`, une équipe, ou `from` et `to` en RFC 3339 (400 jours au plus). Les jours, semaines et mois sont ceux du **site**, dans son propre fuseau horaire (`HOTLOOP_TIMEZONE`). Minuit est le minuit de l'usine, et le jour de 23 ou 25 heures est le jour réel. Une équipe s'écrit `shift:06:00-14:00`, avec un début et une fin sur un quart d'heure dans l'horloge du site, et un `to` qui n'est pas après le `from` passe minuit (`shift:22:00-06:00`). `shift:` est la dernière à avoir commencé, qui est celle en cours quand il y en a une. `last_shift:` est celle d'avant. Une équipe est construite à partir du jour civil : la nuit du changement d'heure est aussi longue qu'elle l'a vraiment été. L'écran a une case Équipe à côté des périodes, et les mêmes noms vont dans la période des outils MCP. Les séries se découpent par pas de `quarter` (8 jours au plus), `hour`, `day` ou `month`.

## L'écran Énergie montre chaque compteur et le coût de la période

L'écran Énergie (groupe Usine) a un sélecteur de période, le coût de la période, le coût par unité produite pour chaque compteur de production, et une carte pour chaque compteur. Une carte montre ce qu'il a utilisé, ce que cela a coûté et une barre par heure (ou par jour). Quand cela s'applique, la carte montre aussi si le compteur est lu, si une partie est estimée et pendant quelle part de la période un compteur de puissance a été lu. Une barre au contour en pointillés est estimée, et un compteur qui ne peut pas être lu dit pourquoi. Chaque mot est dans les 14 langues.

## Des entités que chaque écran et chaque règle peuvent utiliser

Chaque compteur fournit des capteurs que tout écran et toute règle peuvent utiliser :

| Entité | État |
|---|---|
| `sensor.<meter>_today` | ce que le compteur a consommé depuis minuit du site, dans son unité |
| `sensor.<meter>_cost_today` | ce que cela a coûté (un compteur chiffré) |
| `sensor.<production meter>_cost_per_unit_today` | le coût d'aujourd'hui sur les unités produites aujourd'hui. `unknown` tant que rien n'est produit, et quand les compteurs sont chiffrés en deux devises |

Ils sont de la plateforme `energy`, ils lisent, et n'acceptent aucun service. Un compteur qui a cessé de répondre reste ce qu'il avait consommé jusque-là, avec la qualité `uncertain` et `meter_status` qui dit pourquoi.

## Des outils MCP pour les agents

Les agents lisent et gèrent les compteurs par les mêmes routes :

| Outil | Fait |
|---|---|
| `list_energy_meters`, `get_energy_meter` | les compteurs, comment chacun est lu, et la consommation et le coût d'aujourd'hui |
| `get_energy_summary` | ce que chaque compteur a consommé et coûté sur une période nommée, le coût dans chaque devise et le coût d'une unité produite |
| `get_energy_series` | la consommation d'un compteur sur une période nommée, par pas |
| `create_energy_meter`, `update_energy_meter`, `delete_energy_meter` | créer, modifier et supprimer un compteur. Chacun demande un motif et est audité |

Les filtres `meters` et `per` du coût par unité sont des paramètres de requête REST.

## Les sauvegardes et les mises à jour gardent chaque tranche

Trois tables le contiennent (migration 0029) : `energy_meters`, `energy_meter_state` et `energy_buckets`, toutes dans la sauvegarde. La migration 0030 ajoute le prix de puissance aux compteurs et à chaque tranche. Les migrations ne font qu'ajouter. Une tranche pèse environ 100 octets, donc un compteur pèse environ 3,5 Mo par an.

## Ce que vous configurez

* **Nommez un poste dans la requête.** Un poste se nomme `shift:06:00-14:00`, sur un quart d'heure, parce que les intervalles sont des quarts d'heure.
* **La puissance appelée est le quart d'heure le plus haut.** La charge est le quart d'heure le plus haut de la fenêtre multiplié par le prix. Les cliquets, les puissances minimales et les charges de facteur de puissance du fournisseur d'énergie lui reviennent pour ces chiffres.
* **Le tag arrive d'abord.** Ajoutez l'appareil (Modbus, MQTT, OPC UA, ou Emberburn pour un appareil simulé), puis créez le compteur.
