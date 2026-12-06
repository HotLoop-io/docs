---
title: "HMI с висока производителност и уеб HMI"
description: "Софтуер за HMI с висока производителност и уеб HMI в браузъра. HotLoop Glass работи на панел, на стена и на телефон. Безплатно, без лицензни ключове."
sidebar:
  label: "Glass"
---

HotLoop Glass е мястото, където живеят екраните на завода, а екранът Glass е страница с карти, които някой е построил. Индикатори, тенденции, списъци със същности, бутон, който пуска помпата, план на цеха с температурите, поставени там, където са зоните. Направете колкото екрана Glass трябват на завода, дайте всеки на ролите, които се нуждаят от него, или на единствения екран, на който живее, а старото Board е просто един от тях.

It is in HotLoop IoT, Edge and Gateway. The Edge Relay has no UI and no Glass screens. Glass panel mode is built out of this page and nothing else, which is the reason the rest of it is the way it is.

## HMI с висока производителност, създаден за ISA-101

Претрупаните екрани забавят операторите. HotLoop Glass ви дава оператор екрани с висока производителност по ISA-101, които остават спокойни, когато линията е натоварена. [Говорете с инженер](https://hotloop.io/talk-to-an-engineer/).

## ISA-101 HMI, който операторите четат с един поглед

ISA-101 HMI е начинът да пазите картината чиста. HotLoop Glass следва тази практика, за да вижда екипът ви състоянието на линията, а не стена от цветове. [Опитайте HotLoop безплатно](/bg/iot/install/).

## Уеб HMI и уеб базиран HMI софтуер в браузъра

Спрете да правите отделен клиент за всяка станция. HotLoop Glass е уеб HMI и уеб базиран HMI софтуер, който отваряте в браузър. [Опитайте HotLoop безплатно](/bg/iot/install/).

## Мобилен HMI и HMI в браузъра на устройството, което вече имате

Мобилен HMI и HMI в браузъра означават един и същ екран на телефон, таблет или панел. HotLoop Glass е този екран и е адаптивен HMI софтуер: един изглед, който се нагажда от панелен компютър до телефон. [Изтеглете HotLoop](/bg/iot/install/) и отворете Glass на телефона си.

## Защо е построено така

**A card commands nothing.** The first design question for any page of buttons is whether the page is a second way to run the plant. It isn't. A card names a tag, an entity, a script or a recipe, and the browser does what every other screen does with them. A write button posts to `POST /api/write`. An entity's controls call `POST /api/services`. A script button opens the Scripts screen's run prompt and a recipe card opens the Recipes screen's apply drawer. Every one of those has its own permission and meets Safe writes, so a Glass screen can't be a way round either. What `dashboards.write` guards is who decides what the buttons are, which is an engineer's call and is admin-only for the same reason writing a script is.

Последицата: екран Glass, записан от администратор, не прави нищо, докато оператор не натисне нещо, а това, което прави натискането, е точно това, което прави натискането му на всеки друг екран, чак до реда в одита.

**A layout is a flow, not coordinates.** Cards go in reading order. Each says how wide it is out of twelve columns and how tall in rows, and knows nothing about where it lands. Twelve columns on a panel PC, six on a laptop with another window beside it, two on a tablet, one on a phone. A layout of pixel positions is right on exactly the screen it was drawn on, and Glass panel mode has to be right on whichever screen the machine has.

Последицата: никой никога не прави версията за телефон. Няма такава.

**Записите назовават версията.** Двама души, които редактират единекран Glass, е нещо, което се случва при смяна на смяната. Записът носи `version`, при която е бил отворен, а остарелият се отказва с `409`, който казва кой е стигнал пръв. Без това вторият, който натисне Запази, изтрива следобеда на първия, без никой от двамата да го види.

## Моделът

```json
{
  "id": "line-2",
  "name": "Line 2",
  "description": "The extruder, for the floor.",
  "kind": "cards",
  "roles": ["operator", "admin"],
  "homeFor": ["operator"],
  "screens": ["line-2-panel"],
  "position": 1,
  "version": 3,
  "cards": [
    {"id": "temp", "type": "gauge", "title": "Zone 1", "w": 3, "h": 3,
     "config": {"tag": "press-01/Zone1_Temp"}},
    {"id": "go", "type": "button", "w": 3, "h": 1,
     "config": {"tag": "line-02/Speed", "value": 250, "label": "Run at 250", "confirm": true}}
  ]
}
```

- **`id`** са малки букви, цифри, тирета и долни черти, започващи с буква. Намира се в адреса и никога не се променя. `wall` е на стенното табло.
- **`kind`** е `cards` или `wall` за стенното табло.
- **`roles`** са ролите, на които се предлага екранът Glass. Празно са всички роли. Който държи `dashboards.write`, вижда всеки екран Glass, каквото и да казва то, защото трябва да може да поправи това, което никой друг не може да отвори. Роля, на която не се предлага, получава `404` за него по име, така че списъкът на съществуващото не е нещо, което наблюдател може да научи, като пита.
- **`homeFor`** са ролите, за които се отваря, когато влязат без адрес, който да иска нещо. Една роля има най-много едно; екранът Glass трябва да се предлага на ролите, за които е начална страница.
- **`screens`** са физическите екрани, за които е предназначено. Името на екран принадлежи на единекран Glass.
- **`position`** подрежда превключвателя. Новите отиват последни.
- **`cards`** са в реда на четене, до 60 на екран Glass, 2 MB за всички.
- **`version`** се увеличава с едно при всеки запис.

Картата е `id` (уникален в екрана Glass, създаден от страницата), `type`, незадължително `title`, `w` (от 1 до 12) и `h` (от 1 до 8) и `config`, който зависи от типа. Пропуснете `w` и `h` и се използва стойността по подразбиране на типа. Конфигът се проверява строго: ключ, който типът няма, е грешка, а това, което се съхранява, има попълнени всички стойности по подразбиране. Карта, която назовава таг, същност, скрипт или рецепта, които не съществуват, се отказва, когато екранът Glass се запише. Бутон върху таг, който не е отбелязан като записваем, или бутон, чието число е извън обхвата на тага, също се отказва: бариерата би отказала всяко натискане и човекът, който го прави, трябва да чуе това, а не този, който натиска.

## Картите

| Тип | Какво е | Конфиг | Размер по подразбиране |
|---|---|---|---|
| `status` | Устройства онлайн, тагове, които докладват, аларми, историк, време на работа: лентата на Board | няма | 12 x 1 |
| `gauge` | Един таг като циферблата на Board, с отбелязани обхват и граници на алармата | `tag` | 3 x 3 |
| `value` | Един таг като голямо число, оцветено според състоянието на алармата | `tag`, `decimals` | 3 x 2 |
| `trend` | До шест тага от 15 минути до една седмица | `tags`, `minutes`, `labels` | 6 x 3 |
| `entities` | Същностите, които изберете, като собствени плочки със собствени контроли | `entities` (до 30) | 6 x 3 |
| `alarms` | Списъкът с аларми, с Потвърди за този, който може | `outstanding`, `limit`, `devices`, `equipment` | 6 x 3 |
| `button` | Записва една стойност в един таг, след като попита | `tag`, `value`, `label`, `confirm` | 3 x 1 |
| `script` | Изпълнява скрипт през подканата на екрана Скриптове | `script`, `label` | 3 x 1 |
| `recipe` | Избира една от до осем рецепти и отваря чекмеджето ѝ за прилагане | `recipes` | 4 x 2 |
| `markdown` | Текст: заглавия, списъци, получер, курсив, код, http(s) връзки | `text` | 4 x 2 |
| `camera` | Моментна снимка, която се опреснява, или JPEG поток при движение | `url`, `stream`, `refreshSec` | 6 x 4 |
| `map` | План на цеха с поставени върху него тагове на живо | `image`, `markers` | 6 x 5 |
| `setpoint` | Число, въведено за един таг, с граници, единица и потвърждение, и това, което устройството докладва обратно | `tag`, `label`, `min`, `max`, `step`, `unit`, `decimals`, `confirm` | 3 x 3 |
| `symbols` | Картина на машина или на процес: символи, поставени по пиксел върху фон, свързани с тръби, рисувани от техните тагове | `image`, `width`, `height`, `symbols`, `pipes`, `view` | 8 x 5 |

Неща, които си струва да се знаят за онези, които не са очевидни:

- **`button`** изпраща `value` като типа, с който е записана. Числото е число, `true` е булева стойност, низът е текст. `1` и `1.0` са различни записи на PLC и бариерата решава по JSON типа, така че картата не превръща едното в другото. `confirm` е включено, освен ако не е изключено, и тогава пита „това командва истинско оборудване“ с текущата стойност и причина, която отива в одитната следа (`Glass screen <id> / <card>`, ако е оставена празна). Изключването му е за панел, където държането на бутона е целта; това е решение на инженер, а „Потвърждавай преди запис“ в екрана Настройки го връща включено.
- **`alarms`** изброява алармите на целия завод, освен ако не я насочите другаде. `devices` е списък с идентификатори на устройства. `equipment` е списък с идентификатори на възли на оборудване от `GET /api/equipment`, на което и да е ниво (обект, област, линия, клетка), и един възел представлява всяко устройство, поставено в него или под него, така че страницата на една област може да показва алармите на областта и ничии други. С двете аларма се изброява, когато е на едното от тях. Пропуснете ги или ги оставете празни и картата е целият завод, което е правила всяка карта, записана преди тези полета. Лимитът брои това, което остава след филтъра, а `outstanding` продължава да отхвърля това, което се е върнало към нормалното и е потвърдено. Карта, ограничена до място без аларми, казва „тук“, за да не я прочете някой като спокоен завод, а карта, чието оборудване междувременно е изтрито, казва това вместо да показва празен списък. Оборудването се съхранява като идентификатор на възела, така че преименуването или преместването на възел не чупи картата. Екранът Glass се отказва при запис, ако устройство или възел го няма. В конструктора въвеждате пътя (`Plant 2 / Scrubbers / Kettle 3`) и той запазва идентификатора. Тази карта чете дървото, така че ролята се нуждае от `equipment.read` (операторите и наблюдателите го имат).

  ```json
  {
    "id": "kettle-alarms", "type": "alarms", "title": "Scrubber alarms", "w": 6, "h": 3,
    "config": { "outstanding": true, "limit": 10, "equipment": [14], "devices": ["oven-1"] }
  }
  ```
- **`trend`** чертае прозореца, който сте поискали, завършващ сега, а не само отрязъка, който показанията са покрили: `minutes: 480` е ос на последните осем часа с отметка на всеки кръгъл час, във времевата зона на този, който гледа. Таг, който не се е движил, е плоска линия на последното му добро показание, защото така изглежда спряна мелница или затворен вентил, а историкът пази показание само когато стойността надхвърли мъртвата зона, така че в прозореца може да има едно показание или нито едно. Нищо по линията не е измислено. Това, което тагът е държал, когато прозорецът е започнал, е последното му добро показание преди него (`GET /api/history` го казва с `carry=true`) и линията е тази стойност от началото на прозореца до първото показание в него. След последното показание се държи до последния път, когато от тага е имало вест, никога след сега. Няма линия преди първото показание, което някой има, а таг, чието последно показание преди прозореца е било лошо, няма пренос изобщо, защото не се знае какво е държал. Поредица от лоши показания е пролука, както винаги. Едно показание само по себе си е линия до сега или точка, ако няма накъде да се начертае.

  Легендата назовава всяка линия с името на самия таг, същото име, което показва картата с число, без устройството пред него. Две линии с едно и също име от различни устройства запазват пълните си идентификатори, за да ги различавате. `labels` е незадължителен обект от таг в `tags` към текста, който искате вместо това, от 1 до 80 знака, а етикет за таг, който не се чертае, се отказва. Подсказката при задържане винаги има пълния идентификатор до етикета.

  ```json
  {
    "id": "mills", "type": "trend", "title": "Mill temperatures", "w": 6, "h": 3,
    "config": {
      "tags": ["plant-5-temperatures/Large Sand Mill Temperature", "plant-5-temperatures/Small Sand Mill Temperature"],
      "minutes": 480,
      "labels": { "plant-5-temperatures/Large Sand Mill Temperature": "Large mill" }
    }
  }
  ```
- **`camera`** зарежда адреса в браузъра, не на сървъра. Конфигът на картата е четим за всяка роля, която отваря екрана Glass, така че адрес с вход или токен в него се отказва, когато екранът Glass се запише. Използвайте адрес от мрежата на завода, който не изисква такъв, или прокси, което добавя входа. Неподвижно изображение се взема отново на всеки `refreshSec` секунди с параметър на заявката `_hl`, за да не показва браузърът първото завинаги.
- **`map`** е картина и маркери. Картината е http(s) адрес или такава, качена в картата (png, jpeg, webp или gif, до 500 KB, съхранена в картата). Маркерите са тагове, поставени в проценти от ширината и височината на картината, така че остават там, където са сложени, при всеки размер. Това е план на цех, не карта на улици: картата с плочки изисква сървър за плочки в интернет, а панелният компютър на завода обикновено не може да стигне до такъв.
- **`setpoint`** is for a number somebody types: a temperature, a speed, a   level. The field knows the tag's unit (or the card's `unit`) and its limits:   `min` and `max` together, or the tag's own range when the card gives none. A   card can only narrow the tag's range, never widen it, because Safe writes   refuses a value outside the tag's range whatever a card says; a card that   offers more is refused when the Glass screen is saved, and so is a card on a tag   that holds text or a switch (use a `button` for those). Outside the limits, off   the `step`, or not a number, the entry says so under the field and **Set** stays   off. **Set** asks first, with the current value and a reason for the audit   trail, unless the card was built with `confirm` off and Settings does not   override it, then it goes through `POST /api/write`: the master write switch,   the tag's writable flag, the role's permission and the audit row are the same as   for every other write. The card then waits for the device's reading to show the   value and watches it for two seconds more, and says what the device holds:   "Read back 70 C from the device: it is the value sent"; or, if the PLC took the   write and brought it back to its own limit, "The device took 70 C and then   changed it to 60 C"; or, if the reading never showed it, "The device reports   60 C, not 70 C". The "in the device now" line is the live reading all the time,   so it also shows a PLC program overwriting the value later. While the device has no good reading (a PLC that is   off or unreachable) the field and Set are off and the card says the device is not   answering, because a write could only be refused.
- **`symbols`** е картина на машина. `width` и `height` са собственият размер на страницата в пиксели (800 на 450, ако са пропуснати), `image` е по избор фон (http(s) адрес или картина, качена в картата, както при `map`), а `symbols` е списък от неща, поставени по пиксел от горния ляв ъгъл: `{"id": "p1", "type": "pump", "x": 120, "y": 300, "tag": "plc/bPumpRun"}`. Страницата се рисува като едно мащабирано изображение, така че всеки символ запазва мястото си при всеки размер на картата и на телефон. Типовете са `pump`, `motor` и `fan` (въртят се, докато тагът е включен), `valve` (отворен или затворен), `tank` (пълен между `min` и `max`, или диапазона на тага, или от 0 до 100), `heater` и `lamp` (светят, докато е включено), `pipe` (това, което е в нея, се движи, докато нейният незадължителен таг е включен), `readout` (числото, с `unit` и `decimals`) и `label` (фиксиран текст). `invert` чете тага наобратно, а `tone` на лампа (`ok`, `warn`, `bad` или `info`) е цветът, в който свети: лампата за работа е зелена, а лампата за авария е червена, и тагът казва само кога свети. Всеки символ може да носи две правила, които четат таг. `show` го кара да се появява само докато правилото е в сила (`"show": {"tag": "plc/bDoorOpen", "op": "off"}`): докато не е в сила, символът не се рисува, а конструкторът го показва избледнял, за да може все още да бъде избран. `colors` са до четири правила, всяко с `tone` (`ok`, `warn`, `bad` или `info`): първото, което е в сила, боядисва символа в този тон, каквото и да казва собственият му таг, а когато нито едно не е в сила, той се рисува както си е бил. Правилото е `tag`, `op` и, за сравненията, които имат нужда, `value`: `on` (тагът не е 0, по подразбиране), `off`, `eq`, `ne`, `gt`, `ge`, `lt` и `le`. Правило, чийто таг няма добро показание, не е в сила и не скрива нищо, така че загубена връзка никога не кара символ да изчезне. Правилото може вместо това да комбинира правила: `{"all": [...]}` е в сила, докато са в сила всички, а `{"any": [...]}`, докато е в сила някое (AND и OR на ПЛК), до три нива дълбочина и осем части, и няма собствен таг. Загубен таг прави `all` да не е в сила, а `any` е в сила през останалите. Лампата може да носи и правило `lit` вместо своя таг, за лампа, която светва от сравнение или комбинация (`"lit": {"tag": "plc/Mode", "op": "eq", "value": 3}`); тогава не ѝ трябва таг. Таговете на правилата са тагове, които екранът назовава, така че файлът на екрана ги изброява и ги премества с останалото. Символът казва състоянието си с думи, както и с цвят (надпис и заглавие), рисува се червен или топъл, когато тагът му е в аларма или се е върнал от такава, и е избледнял с "no reading", когато тагът няма добро показание. Движението спира, когато човекът е поискал от системата си по-малко движение. Символите са нарисувани от HotLoop за HotLoop; нито един не е зает. Символ с таг отваря този таг при щракване, като карфица на плана. Не командва нищо: за това сложете до него карта `setpoint` или `button`. В конструктора символ се взима и премества с показалеца, или със стрелките (Shift премества с десет пиксела), или му се дават пикселите по число.

  **Процесни символи и тръби.** Картата symbols е и P&ID. Освен типовете по-горе поставя `controlvalve`, `checkvalve`, `compressor`, `heatexchanger`, `filter`, `vessel`, `flowmeter`, `instrument` (ISA балон: неговият `label` са буквите и показва числото на тага си), `junction`, `source` и `sink`. Символът има `rot` (`90`, `180` или `270`), за да се върти по четвърт оборот около центъра си; текстът не се върти. Повечето символи имат точки за свързване: `in` и `out` на помпа, `top`, `bottom`, от `left-1` до `left-3` и от `right-1` до `right-3` на резервоар, `w` и `e` на вентил, и така нататък. Тръба свързва две от тях:

  ```json
  "pipes": [
    { "id": "tank-out", "from": { "symbol": "tank-1", "port": "bottom" },
      "to": { "symbol": "p1", "port": "in" }, "medium": "water", "tag": "plc/Flow" }
  ]
  ```

  Съхранява се само това, което е свързано. Страницата изчислява маршрута навсякъде, където рисува тръбата: прави ъгли, в обход на всеки символ на страницата с отстъп, с възможно най-малко завои, а тръба, която излиза от символ, излиза към страната, накъдето гледа точката му за свързване. Преместете символ и тръбите му се прокарват отново, докато той се движи, в конструктора и във файл, записан на диска. Т е символ `junction` с три тръби към него (точките му `n`, `e`, `s` и `w` са всички в центъра му), а в конструктора пускането на тръба върху друга разделя тази тръба със съединение вместо вас. `medium` е едно от `process` (по подразбиране), `water`, `wastewater`, `fuel`, `oil`, `air`, `steam`, `gas`, `chemical`, `coolant`, `hydraulic`, `vacuum`, `nitrogen`, `power` или `signal`. Всяка има свой цвят, а signal и power имат и собствен шаблон на линията, така че тръба никога не се различава само по цвят. `tag` (с `invert`) казва кога средата се движи в тръбата, от `from` към `to`, а `flow` го казва с правило, същите правила, които ползват `show` и `colors` на символ. Тръба без нито едното от двете се рисува пълна и неподвижна. `label` е до 24 знака по протежение на тръбата. Тръбата държи един таг или едно правило, не и двете. Страница побира до 120 символа и 240 тръби.

  **Лентата с инструменти.** Всяка карта symbols, когато се гледа и когато се изгражда, има лента с инструменти горе вдясно: увеличаване, намаляване, побиране на страницата, мини картата и изгледът с висока производителност. Мащабирането е и Ctrl с колелцето (обикновеното колелце продължава да превърта екрана Glass), `+`, `-` и `0` на страницата; плъзнете страницата, за да я преместите. След като е увеличена, мини картата показва цялата страница с рамка там, където сте, а натискането или плъзгането по нея ви отвежда там. Изгледът с висока производителност е сивата страница по ISA-101: сиво оборудване и сиви тръби, по-тъмно запълване за работещо или отворено вместо зелено, средата на тръбата като кратък код до нея (W за вода, S за пара, SIG за сигнал) и цвят само върху това, което е в аларма или е боядисано от правило. `view`, зададено на `hp`, кара страница да се отваря в него; лентата превключва в двете посоки за този, който гледа, и с това нищо не се съхранява. Потокът се анимира само когато човекът не е поискал от системата си по-малко движение.
- **`markdown`** се изгражда в DOM възли и никога в HTML, така че нищо, въведено в него, не може да стане маркиране или скрипт.
- **`gauge`, `value`, `map`, `setpoint`** показват „вече не е на този gateway“, ако тагът им бъде изтрит, след като екранът Glass е записан, вместо циферблат, който никога не мърда.

## The panel card

A `panel` card is a whole operator screen drawn the way an engineer laid it out: elements placed in a box (text, buttons, toggles, entries, bars, pictures, other boxes), each with the colors, text and visibility that follow the plant, and presses, releases and entries that do things. It is what a Perspective project comes across as ([Perspective import](/bg/iot/perspective-import/)), and it is still a card: a screen file carries it, the roles that may open the Glass screen see it, and a card commands nothing of its own. Every write a button makes is a `POST /api/write` as the person who pressed it, and meets the same gate.

The config keeps the text people wrote, so a screen file reads like the screen it came from:

* `width`, `height`: the box the elements are placed in, scaled to the screen.
* `root`: a box. A box places its children by fraction (`mode` percent, `pos` x, y,   w, h from 0 to 1) or by pixel (`fixed`). Element types: `box`, `text`, `button`,   `toggle`, `input`, `number`, `image`, `bar`, `alarms`, `alarmlog`, `view`, `spark`,   `flow`, `alarmbanner`.
* `props`: what the element shows (`text`, `enabled`, `style`, and so on). A style is   an allowlist of CSS properties with no address in it.
* `bind`: a property and the expression that drives it, for example   `"style.backgroundColor": "if(tag(\"[edge]M1/Sts_Run\"), \"#D7E5DC\", \"#E1E5E7\")"`.   The language has `tag`, `if`, `isGood`, `getBit`, `numberFormat`, `toStr`,   `replace`, `now`, `dateExtract`, `dateFormat`, `upper`, `isAuthorized` and a few   more, the operators `+ - * / % = != < <= > >= && || !`, and `{view.params.x}`,   `{view.custom.x}`, `{page.props.path}` and `{session.props.auth.user.userName}`   references. A tag with no good reading is a bad value, and `isGood` tells it apart.
* `on`: an event (`action`, `press`, `release`, `cancel`, `leave`, `startup`,   `shutdown`) and the handler, a small Python: assignment, `if`, `for`, `def`,   calls, lists, dicts, slices, the arithmetic and bit operators. It reads and writes   tags, opens and closes popups, navigates, checks the person's security levels and   queries alarms. A handler that calls anything else cannot be saved.
* `params`, `custom`: the panel's parameters and its own values, each with an   expression that keeps it current. A faceplate takes its parameters from whatever   opened it.
* `path`, `route`, `hidden`, `popup`, `docks`: how the others open it, the address it   is a page at, whether the switcher lists it, how a popup opens, and the panels   drawn along its top and bottom.
* `spark`: a small trend of one tag from the history (`props.tag` or a binding on   `tag`, `minutes`, `step`, `min`, `max`, `threshold`, `color`, `unit`, `format`), ending   at the reading the page holds now. `flow`: a track that moves while its `active`   binding is true (`direction` 1 or -1, `thickness`, `color`), still when it is not,   and still for a person who asks their device for less motion. `alarmbanner`: the   worst alarm standing, its priority by number and shape as well as color, the count   at each priority, and Acknowledge for whoever holds `alarms.ack` (`readOnly: true`   leaves the button off, for a wall board).
* `themes`: the CSS custom properties a panel's styles read as `var(--name)`, one set   for `light` and one for `dark`, applied as the person switches theme. A panel with   one set draws it in both. `phone`: the `path` of the panel a screen under 700   pixels wide draws in its place, laid out for a phone at its natural size.
* `tags`: which device each tag provider is. `[edge]A/B` is the tag `A/B` on the   device `tags.edge` names, so moving a panel to another PLC is one entry   (`remap.devices`).

Saving parses everything and names every problem by element. A panel screen can be 4 MiB with its pictures inside.

## Стенното табло

Стенното табло е екранът Glass `wall`, вид `wall`. Винаги е там, не може да се изтрие и няма карти: индикаторите му са таговете, закачени на екрана Board, пазени в собствената настройка на екрана Glass, където винаги са били. `GET` и `PUT /api/board`, адресът `#board`, изборът за закачане и влаченето за подреждане са недокоснати.

Това, което получава от това, че е екран Glass, е превключвателят (той е първата пилюла на всеки екран Glass, а Board също има лентата) и назначенията: може да се предложи на някои роли, да е начална страница на роля и на физически екран. Телевизор на стената отваря `/?screen=wall-tv` и получава Board без заглавната лента и разделите.

## Роли и екрани

**По роля.** `roles` решава на кого се предлага екранът Glass. `homeFor` решава къде попада една роля. Оператор, чиято начална страница е `line-2`, отваря HotLoop на Линия 2. С фрагмент на URL в адреса (`#alarms`) страницата се отваря там, където казва адресът.

**По екран.** Екранът е физически дисплей. Отворете HotLoop на `/?screen=<name>` и той показва екрана Glass, чийто `screens` има това име, без заглавна лента, без раздели и с по-големи цели за допир, защото никой, който минава покрай панелен компютър, няма нужда от изход от страницата. Име, което никой екран Glass няма, го казва вместо да показва нещо друго.

**A panel signs people in, not itself.** With nobody signed in it shows a single "PIN or badge" field. An operator types their PIN, or scans their badge (a keyboard-wedge reader types it into the field), and the panel opens the Glass screen. Their name and a **Sign out** button sit in the corner, since the header that would show them is gone. Every write a button on that Glass screen makes goes through Safe writes as that person, and the audit trail and the Logbook name them: "olga wrote 250 to line-02/Speed", not "panel-3". After fifteen minutes of nobody touching the screen (a setting) the panel signs them out and goes back to the field, and a write sent after that is refused. An admin gives each person a code under **Settings, Users**. The whole of it, what a badge is, how the code is stored and what it does not do, is in [Authentication and users](/bg/iot/authentication/#киоск-панели-pin-или-карта-и-изход-при-бездействие).

На вашия собствен компютър нищо от това не важи: вие сте вписан с паролата си, записът на бутон минава направо през бариерата и записва вас, и няма изписване при бездействие. Панел, който е бил вписан с постоянен оператор акаунт, както трябваше да се управлява панел преди ПИН кодовете, още работи и още пише като този акаунт. Не давайте такъв вход на споделен панел.

This is what Glass panel mode is: a Glass screen with `screens` set, on a machine that opens that address, with the people at it signing in by PIN or badge.

## Изграждане

Който държи `dashboards.write` (администраторите), вижда **Редактирай** на екран Glass и **Нов екран Glass** в лентата. По време на редактиране:

- картите са неактивни, така че хващането на бутон, за да се премести, не може да го натисне;
- влачете карта върху друга, за да я поставите там, или използвайте стрелките в лентата ѝ с инструменти, които са това, което има телефонът, защото сензорният екран не започва влачене;
- влачете ъгъла за преоразмеряване: ширината се залепва за колона от дванадесет, височината за ред;
- зъбното колело редактира картата, бутонът за копиране я дублира, кръстчето я изтрива;
- **Настройки** са името, на кого се предлага, за кого се отваря първо, физическите му екрани и мястото му в превключвателя.

Нищо не се записва, докато не натиснете **Запази**. **Отхвърли** изхвърля промените. `409` при запис означава, че някой е записал първи: страницата предлага да се зареди неговото.

**Експорт** (до Редактирай) записва екрана Glass на екрана като файл, а **Импорт** (в лентата до Нов екран Glass, за този, който държи `dashboards.write`) зарежда такова в тази инсталация, така че екранът е данни на клиента и се мести между инсталации, без никой да го изгражда наново. Вижте [Файлове с екрани](/bg/iot/screen-file/).

## Оформление

| Ширина | Колони | Карта с `w` заема |
|---|---|---|
| Над 1100 px | 12 | `w` |
| От 700 до 1100 px | 6 | половината от `w`, закръглена нагоре |
| От 480 до 700 px | 2 | една или и двете, когато `w` е над 4 |
| Под 480 px | 1 | цялото |

Редовете са 76 px с празнина от 16 px при широките оформления. На телефон картата е толкова висока, колкото е съдържанието ѝ, с минимум от редовете ѝ, така че нищо не е отрязано. Превключвателят се превърта настрани в себе си, а страницата никога.

## На телефон

Уеб интерфейсът се инсталира на телефон и се отваря без връзка. Това е същата страница с манифест, икони и service worker, сервирана от самия HotLoop, така че няма какво да се изгражда и нищо за инсталиране на сървъра.

**Инсталиране.** На Android менюто на Chrome има **Инсталирай приложението**. На iPhone листът Споделяне на Safari има **Добави към началния екран**. Отваря се на цял екран, с името на завода, а на Android продължително натискане върху иконата му предлага Аларми и Glass. Браузърът инсталира страница и изпълнява service worker само през **https** или на `localhost`. На обикновен `http://` адрес на завод HotLoop все още се отваря в раздел точно както винаги, но не може да се инсталира и няма да работи офлайн. Сложете сертификат отпред за телефоните (ingress или reverse proxy, което вече имате). Браузърът ви казва защо не инсталира: инструментите за разработчици на Chrome, Application, Manifest.

**Какво пази.** Самата страница и последния отговор на четенията, които човек гледа: списъка с аларми, екраните Glass, показанията и състоянията на същностите, устройствата и таговете, състоянието, дървото на оборудването и board. Докато страницата е отворена и свързана, ги иска веднъж в минутата, за да има какво да отвори, а не докато телефонът е в джоба. Отворете я без връзка и страницата се зарежда, списъкът с аларми и екраните Glass показват каквото телефонът е видял последно, и лента най-долу го казва, с часа:

```
Offline. This is what this phone last saw as of 10/22/2026, 05:42:23. Nothing you
do here is sent until the connection is back.
```

Когато връзката се върне, в рамките на няколко секунди лентата изчезва, екранът се опреснява от отговори на живо и потокът на живо се свързва отново.

**Офлайн и никога невписан.** Телефон, който има приложението, но не е вписан (никога не е бил или се е изписал, което изпразва това, което е пазел), няма какво да покаже без връзка, затова показва екрана за вход и казва защо: HotLoop не отговаря оттук и продължава да опитва. В мига, в който HotLoop отговори, страницата сама се презарежда в истинския вход. Никога не показва приложение с нищо в него.

**Какво не прави никога.** Нищо, което променя каквото и да е, не се изпраща от офлайн страница. Запис, независимо дали е стойност към таг, скрипт, рецепта или потвърждение, се отказва, преди да напусне страницата, с причината:

```
You are offline, so nothing was sent. Everything here is as of 10/22/2026, 05:42:23.
Try again when the connection is back.
```

Service worker не отговаря на запис, не го пази и не го слага на опашка и в него няма синхронизиране във фонов режим. Команда към оборудване се изпраща само от човек, който гледа отговор на живо, а бутон, натиснат без връзка, не чака някъде да излезе по-късно. Потвърждаването от известие е отделно нещо и се нуждае от мрежата по същия начин: приложението ntfy натиска собствения си бутон.

**Какво не пази.** Потока на живо, тенденциите и историята, дневника, настройките, потребителите, политиката за ескалация и всичко за известията. Част от тях са твърде големи и различни всеки път, за да си струва да се пазят, а част съдържат неща (ntfy темите на хората, акаунтите), които не принадлежат на кеша на телефона, така че тези екрани се нуждаят от отговор от HotLoop.

**На телефона.** Каквото се пази, живее в кеш хранилището на браузъра на този телефон, най-много 200 отговора, най-старите се изхвърлят първи. **Изписването го изпразва**, както и сесия, която е изтекла или е отменена (първото `401` го изпразва). Пази се само вписана сесия, така че офлайн телефон никога не се отваря върху чужди данни. Нова версия на HotLoop получава собствен кеш на страниците и старият се изтрива; страницата се взема на живо, когато има връзка, така че нова версия или преименуван завод се показва при следващото отваряне.

Същият тест маха сървъра, за страницата и worker-а еднакво, и презарежда: страницата се отваря, списъкът с аларми и единекран Glass показват каквото е запазено, записът към таг и Потвърди са отказани и двата, алармата все още е непотвърдена, а одитът на записите е празен, след като връзката се върне, и изписването изпразва запазеното. Изпълнено на истински хардуер (2026-11-17), включително инсталиране на истински телефон, Safari на iPhone и отпадане на Wi-Fi на истински завод.

## Права

| Право | Наблюдател | Оператор | Администратор |
|---|---|---|---|
| `dashboards.read` | да | да | да |
| `dashboards.write` | не | не | да |

Четенето е на всяка роля, филтрирано от `roles`. Писането е на администратора. Това, което може да направи една карта при натискане, са собствените права на натискащия човек: наблюдател вижда бутон за запис изключен, а сървърът би го отказал, ако мине покрай това.

## API

| Метод | Маршрут | Право |
|---|---|---|
| `GET` | `/api/dashboards` | `dashboards.read` |
| `POST` | `/api/dashboards` | `dashboards.write` |
| `GET` | `/api/dashboards/{id}` | `dashboards.read` |
| `PUT` | `/api/dashboards/{id}` | `dashboards.write` |
| `DELETE` | `/api/dashboards/{id}` | `dashboards.write` |
| `GET` | `/api/dashboards/{id}/export` | `dashboards.read` |
| `POST` | `/api/dashboards/import` | `dashboards.write` |

Справката с тела и грешки е в [HTTP API](/bg/iot/api/#glass). Всяко създаване, запис и изтриване е в регистъра като събитие `config` върху субекта `dashboard:<id>`, така че дневникът казва кой е променил това, което показва един панел.

Таблицата е `dashboards`, добавена в миграция 0023 за PostgreSQL, TimescaleDB и SQLite. Тя само добавя ([Миграциите само добавят](/bg/iot/migrations/)). Редът на стенното табло се създава от приложението, когато за първи път бъде поискан, а не от миграцията, така че база данни, възстановена от резервно копие, направено преди екраните Glass, го има отново.

## Какво не е тук

- **Оформления с точност до пиксел.** Нарочно, по-горе. Ако HMI на машина наистина се нуждае от контрол на фиксирано място, това е екран, построен за тази машина, и не е това, което е тази страница.
- **Видимост по карта.** Екранът Glass се предлага на роли; картата не. Две аудитории с различни карти са два екрана Glass.
- **Карта с плочки.** Вижте картата `map`.
- **Екрани Glass в Edge Relay.** Няма интерфейс.
