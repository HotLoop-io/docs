# AGENTS.md

## Fireball Website Language Guide (Eric's, the source of truth)

> The Google Doc is the source of truth for every word a buyer reads: Scout owns it in the Red Team shared drive, Eric Seme decides it, and the copy in this repo follows it the same day it changes. Read all of it before writing or changing a line here. A draft has passed the sales-voice gate only after a writer ran every check in section 7 on the real text; a clean Vale run proves the word checks and nothing else. The gate in this repo (`SalesVoice.Guide*` rules) fails the build on short-sentence chains, Hold notes, negative framing, engineering jargon and post-quantum positioning errors. Marketing owns marketing copy: press releases and posts are Eric's, never written here.

<!-- language-guide:begin -->

Fireball Website Language Guide
Flat copy is why clicks are low, and this guide exists so nobody ships it again. Eric Seme, CEO of Fireball Industries, set the test. Copy that reads like "See Spot run" fails however correct it is, because the buyer who hits it leaves. Every writer reads this guide before writing on embernet.ai, fireballindustries.com, hotloop.io or stablewerx.com, including store and docs. That covers people, the AI coding tools that regenerate pages for Patrick, and Scout's copy sweeps.


Paste the whole guide into the AGENTS.md file of any site repo and it works as instructions. Every rule says what to do. Where its sources differ, the Fireball Sales Voice Profile in the Sales & Marketing shared drive wins, because it is the single current source for Fireball's voice. Where a rule and a habit disagree, the rule wins. Version: December 30, 2026.
1. Make every page sell: open on the pain, close on one outcome
Every page exists to bring in traffic and turn it into orders. A page that informs without selling hands the buyer to a competitor who sells.


* Open on the buyer's pain, in the buyer's words. Downtime, a stalled line, locked code, aging PLCs, a failed audit, license bills and cost overruns all qualify.
* Sell the payoff behind every feature, because buyers pay for results. A line back up and running, a plant that owns its code, lower cost and less downtime all sell.
* Ask "So what?" of every spec until the line reaches a result the buyer will pay for.
* Make one confident claim per line and put its proof in the next line. Superlatives Eric has stated ship at full strength, each with its proof beside it.
* Give a reason to act now, and end every section on one CTA that names an outcome.
* Say why this approach beats the alternatives, so the page sells the concept and does more than list features.
* Build each page around one buyer: their role, their pain, their search and the payoff that earns the click.
* Lead with what most OT security tools cannot say. EmberNET offers post-quantum encryption on every link and zero inbound ports. It puts a node on every machine, and EmberSecurity watches it 24/7. The platform is completely resistant to AI attack.
* Use remote access, VPN paths and PLC uploads only as support for those differentiators, because every competitor already says them.
* Market each product as its ideal, the one a buyer wants to buy. A capability the copy names that is not built yet goes on a short feature list for Patrick.
* Treat the capabilities Eric states as true, and keep each one at full strength.
* Speak to the reader as "you", in the active voice.
2. End the See Spot run copy: headlines with tension, prose with rhythm
Eric's standard is a sharp engineer selling to another engineer. Copy like "The sun is bright. I like to play in the sun." is correct and still fails, because it gives buyers no reason to stay.
Remove these seven failures, because each one sends buyers away
1. Strings of short declarative sentences. "The historian is inside. Alarms are inside. Writes are safe." Three facts arrive with no link between them, so the reader gets no cause and no payoff.
2. Headings that are labels. "History on the box" and "Alarms operators trust" name a topic and promise nothing.
3. Headings that are riddles. "Your SCADA keeps reading, nothing on the screen changes" needs the paragraph below it to decode.
4. Headings that are fragments. "Beyond the OPC server" and "Ride out the dead link" leave the buyer guessing what the page sells.
5. Paragraphs that open on a bare fact. A product statement with no buyer problem in front of it gives the buyer no reason to read on.
6. Label-and-value fragments. "23 µs worst case, over 24 hours and 627 million wake-ups." states a measurement and stops before the payoff.
7. Headings that read like a missing feature. "No screen, no database, no way to write" sounds like a list of what the product lacks.
Write headings a scanning buyer understands alone
* Give every heading a tension: a pain, a stake, a contrast or a payoff. A number, a competitor or a before and after makes it sharper. This covers H1, H2, H3, card titles and buttons.
* Test each heading alone, the way a buyer scanning the page sees it. A heading that needs its paragraph to make sense gets rewritten.
* Write headings as full thoughts in everyday words, because riddles, fragments, inside jargon and wordplay all lose the scanning buyer.
* Name what the buyer gains in the heading, so no heading reads like a missing feature.


Eric has approved "Swap out Kepware without redoing a single SCADA screen" and "Lose the WAN, keep the line running". He also approved "Skip the $18,500 HighByte subscription".
Write prose with rhythm: vary length and join facts with so and because
* Vary sentence length, and join related facts with so, because, while and which. A short sentence lands as a punch after a longer one.
* Count a sentence of 8 words or fewer as short. Three short sentences in a row fail the page, so merge them or put the cause between them.
* Open every paragraph with the buyer's problem or the payoff, then give the proof.
* Write plain adult words that are specific. Keep protocol and standard names exactly as written, such as Modbus TCP, IEC 61131-3, Sparkplug B and IEC 62443.
* Make every line plain to a first-time buyer. Replace coined phrases and compressed jargon with a full sentence that says what the product does.
See each failure beside its fix
Failure
    Before
    After
    Run of short sentences
    The historian is inside. Alarms are inside. Writes are safe.
    The historian, the alarms and the writes run on the box beside the machine, so a dead WAN costs you nothing.
    Label heading
    History on the box
    Keep every reading when the WAN drops
    Fragment heading
    Ride out the dead link
    Lose the WAN, keep the line running
    Fragment heading
    Beyond the OPC server
    Skip the OPC server and serve OPC UA to your SCADA from the box beside the PLC
    Riddle heading
    Your SCADA keeps reading, nothing on the screen changes
    Swap out Kepware without redoing a single SCADA screen
    Missing-feature heading
    No screen, no database, no way to write
    Read your PLC the same hour you install HotLoop, with no login and no license key
    Label-and-value fragment
    23 µs worst case, over 24 hours and 627 million wake-ups.
    23 µs worst-case jitter. Hard real-time, so you can run real control logic on the box beside the machine, not just monitoring.
    Vanity count
    381 tagged releases between February 6 and October 20
    You see every node, app and user at every site from one console. Every link is post-quantum encrypted, and no inbound port opens at the plant.
    

The heading and sentence-run rows come from the HotLoop comparison page copy Eric flagged on December 14, 2026. The 23 µs and 381 rows come from the live pages embernet.ai/emberrtos.html and embernet.ai/embercore.html.
3. Write pages that convert: H1, hero, length, CTA, proof and SEO
* H1: state the buyer's outcome, with a true number, time or named result where one exists. Put the category label in the first sentence under it, and carry one keyword per H1.
* Hero: 40 words or fewer, opening on the pain and ending on the payoff.
* Reading level: Flesch-Kincaid grade 8 or lower, with every sentence at 20 words or fewer. A protocol or standard name counts as one word.
* Length: a landing page runs about 250 to 725 words, because tight pages convert best.
* CTAs: write each as verb plus object that names the outcome. Good ones are Start the free Pilot, Book engineering hours, Talk to an engineer and Request a quote. Replace Learn more, Get started, Read more and Click here with the outcome the click delivers.
* Proof: put a concrete product fact, a measured result or a published standard within one screen of every CTA. Place the same proof beside every superlative, and use real results only.
* Spec tables: give every product page a scannable HTML spec table.
* Title tag: 40 to 60 characters, with the primary term once and the brand last.
* Meta description: open with a verb, state the offer, and stay at 155 characters or fewer.
* Keyword placement: use the keyword once each in the title, the H1, first 100 words, one H2 and one link. Skip keyword chains and "near me" phrases.
* After launch: check Search Console click-through rate 28 days after a title ships. Rewrite the title when CTR trails its position.
* Page structure: keep the live nav and page structure as they are, and change only the copy a rewrite names. Homepages stay general, while a vertical or a use case gets its own landing page and one homepage link.
* Approved copy: an approved homepage hero or block ships word for word.
* Page copy only: a page holds sales copy and nothing else. Google Doc links and source notes stay in the brief.
* Video: every video is click-to-play, so a page loads with no video playing and no sound.
4. Keep every claim at full strength: the banned list
Hedges, caveats and disclaimers cost the sale, because a buyer reads doubt as a reason to wait. State each capability as a flat fact about what the product does and how to use it. State each limit as a positive decision, such as "Contact window: Mon-Fri 9-5 ET".


This list is the one place the banned words appear, because the grep in section 7 needs them spelled out.


Banned words: may, might, could, should consider, likely, perhaps, possibly, only if, TBD, noise, harder to, helps, can help, reduces the risk, designed to, aims to.


Banned forms: caveats, fine print, disclaimers, n/m, vendor-neutral, vendor-agnostic, AI-resistant, dead CTAs such as Get started, and "open source" wherever it calls a Fireball-written app open source.


Instead of
    Write
    a hedge in front of a claim
    the claim, stated flat
    vendor-neutral, vendor-agnostic
    works with the brands you run
    AI-resistant
    completely resistant to AI attack
    open source (for Fireball-written apps)
    source available
    a warning line that starts with a negative
    the same limit as a positive decision
    a disclaimer beside a standard
    the standard's name, alone, except "IEC 62443 compliant" when a page targets the "iec 62443 certification" keyword
    

* When a page targets the "iec 62443 certification" keyword, write "IEC 62443 compliant" and never "IEC 62443 certified", because buyers who care about this standard ask for compliance documentation and Fireball claims that compliance. Name every other standard, and IEC 62443 everywhere else, with nothing more and no qualifier of any kind beside it.
* Reserve certified, authorized and official for Fireball's own programs. "Certified integrator" is the approved name of EmberNET's partner program, and third-party brands never get those words.
* Reword a permission or a third party's fact with "can" or "is allowed to", so the grep stays clean.
* Keep public copy to public facts: list prices, product capabilities and published standards. Internal pricing, wholesale pricing and financials stay out.
5. Get products, prices and names right every time
Copy every price exactly as the live site shows it
Copy prices, units and tiers exactly as the live pricing page shows them at https://embernet.ai/pricing.html. Any change needs Eric's explicit approval.


Plan
    Price
    Pilot
    Free
    Starter
    $2,500 per month
    Pro
    $5,000 per month
    Extra control planes
    $320 per extra control plane
    Work
    $600 per month, plus $400 per extra control plane
    Home
    $10 per month or $99 per year, with the $49.50 Christmas pre-sale while the live pricing page shows it
    

The $49.50 pre-sale is intentional, so copy it as written while the live pricing page shows it, and drop it when the page does. EmberNET's fee is flat per organization, with no charge per payload and no usage scaling. Sell one predictable bill.
Sell source available under the exact license names
* EmberNET's license is the EmberNET Source License 1.0. It converts to AGPL-3.0-or-later four years after each release.
* Sell it as "source included". Every Fireball-written app ships with full source and runs on EmberNET. Any company can change it with an AI coding tool.
* HotLoop's license is the HotLoop Source License Agreement 1.0.
* Bundled third-party projects keep their own licenses and their own names.
* Fireball apps are source-available, not open source. The source is free to EmberNET members, and it is not distributed on the open internet unauthenticated. Copy describes this access model, free for EmberNET members and not published openly, and it never calls the apps "open source." Use "source available" or "source included" depending on which fits the sentence naturally for good writing. Use "source available" when describing what the model is, because the source can be obtained: "The full source is available to every EmberNET member." Use "source included" when describing what the buyer gets, because the source comes with it: "Every EmberNET plan ships with the source included." Pages that target the keywords "docker alternatives open source" and "hashicorp nomad open source alternative" use compliant language such as "source available alternative" or "source included alternative."
Spell every product name the way the buyer sees it
* Write Plasma, and keep the name Crucible off every page.
* Write EmberNET Home and EmberNET Work, because Homefire is retired.
* Write HotLoop Relay on first mention and Relay after that.
* Write CODESYS first in every PLC list, and end every brand list open: "CODESYS, Rockwell, Siemens and more". Say "works with the brands you run".
* Keep NET capitalized in EmberNET (write EmberNET in prose and emberNET as the stylized mark). Write the legal name of the company behind stablewerx.com as Stableworks LLC, and its brand as StableWerx (always one word, never two words).
* Write IPLUSMOBOT as one word. Fireball distributes IPLUSMOBOT AMRs, and Vulcan is Fireball's own AMR.
* Describe HotLoop as a separate company and a software product, and call it neither a controller nor a PLC.
* Write EmberNET as HotLoop's premier deployment platform. The "Powered by EmberNET" logo sits in the bottom bar of hotloop.io and stablewerx.com.
Sell the positioning Eric has approved, claim by claim
* Approved named industrial proof is DayGlo and Shepherd Boy Farms. All other customer case studies stay anonymous, reading "a global manufacturer" with only the work and the result.
* Security copy says "most OT security tools" and names no competitor. Comparison pages name the rival in the heading.
* EmberNET is cloud-independent software that runs on compute the customer already has. EmberNET sells no compute and has no pay-as-you-go.
* Fireball Industries supplies compute through partners or VPC instances, so "we can supply the compute" is approved copy.
* SUSE stays out of every page, because EmberNET is a standalone platform.
* "AI-secure" is the approved term. Old factory equipment breaks when upgraded, so EmberNET sits in front of each machine as a secure gateway. It segments the attack surface and pairs with zero inbound ports and post-quantum encryption.
* "Control the AI you deploy" is a separate angle with its own page. Zero-trust networking and containers let a company control the AI it runs in its own infrastructure.
* EmberNET runs a company's entire infrastructure on its own servers and any cloud. That covers the plant floor, office IT, business apps and data. Decks and landing pages say so, and the homepage stays general.
* Sell real time as "23 µs worst-case jitter in a hard real-time OS". It is deterministic enough to run real control logic on the box beside the machine. The 24-hour, 627-million-sample results live on deep pages as a published test case.
* Sell remote work as "program and manage every machine from anywhere, with zero inbound ports". Cities and miles appear only on the map counter.
* Sell the live OS update. The operating system stays current while your apps stay the same, because each app runs in its own container. A bad update rolls back to the previous snapshot with one command.
* Leave release counts, cycle counts and release-cadence lines off every page.
* Keep Node-RED off embernet.ai pages, except the App Store catalog. The EmberNET side runs its logic in HotLoop.
* Write HotLoop copy as running on any low-cost box next to a machine, and name no Raspberry Pi.
* Make every HotLoop call to action read "Set up a free demo". It opens a page that says HotLoop runs on EmberNET and invites the visitor to set up a free tier.
* On fireballindustries.com, "Talk to an engineer" files a support ticket at https://fireballindustries.com/contact-us/#contact-us.
* List everything Fireball offers in one list as Fireball's solutions. State partner claims flat, as in "Fireball is a CODESYS System Partner", and point to no directory as proof.
Ship these approved blocks word for word
EmberNET runs your industrial infrastructure, from the machine to the edge to the data center. It runs real-time control, your apps, your databases and your building systems on one platform. Every link is post-quantum encrypted, no inbound ports are open, and EmberSecurity watches it all 24/7.


The security hero reads "Keep the machines. Lose the risk."
6. Fix the repeat mistakes that keep shipping
These are real misses from the implementation log. Each one shipped after the approved text was available, so each one is now a standing rule.


Rule
    Before
    After
    State every control as a positive decision
    HotLoop lists what each one is and how HotLoop [hedge verb] talk to it. Active probing stays off until you name a network, because a port sweep has knocked over PLCs.
    It lists what each one is and how HotLoop talks to it. Active probing starts on the network you name, and you approve every device before HotLoop adds it.
    Standards by name only
    What it does and does not cover for IEC 62443 ... It is not a certification of your plant.
    Standards: IEC 62443. When a page targets the "iec 62443 certification" keyword, write "IEC 62443 compliant".
    Sell "from anywhere" and keep miles on the map
    An engineer in Austin, Texas ... Cleveland, Ohio, about 1,200 miles away.
    You program and manage every machine from anywhere, with zero inbound ports.
    No release counts
    EmberCORE ships small, tested releases often. The embernet.ai page counts 381 tagged releases between February 6 and October 20, 2026.
    The operating system stays current with live updates. Your apps stay the same, because each one runs in its own container. A bad update rolls back to the previous snapshot with one command.
    23 µs is worst-case jitter
    Real-time 23 µs worst-case wake-up, measured over 24 hours
    23 µs worst-case jitter in a hard real-time OS
    Premier deployment platform
    You run it through EmberNET, HotLoop's Gold Licensee
    EmberNET, HotLoop's premier deployment platform
    No source notes in page copy
    (Sources: Rancher install docs, K3s requirements docs.)
    Remove the line.
    State every claim flat
    The HotLoop IoT listing in the EmberNET docs describes exactly how it runs there.
    It installs with no login and no license key.
    No disclaimers in new posts
    I will be exact about each. That one is not automatic. None of this means you should skip a pilot.
    Every update rolls back to the previous snapshot with one command.
    Use "source available" when describing the model, "source included" when describing what the buyer gets, whichever fits the sentence naturally
    Hearth is open source
    Hearth is source included under the EmberNET Source License 1.0.
    Approved text ships word for word
    Pull the power with the link up and you lose what was in memory, about one poll, and the docs say so.
    Keep the machine running when the WAN dies. HotLoop Edge stores and forwards every value and serves OPC UA to your SCADA.
    7. Check every page before it ships: the pre-publish checklist
Run these seven checks on the real output, whether page, Doc or draft. Fix every hit before anyone sees it.


1. Grep for the banned list. Run the grep command under this list and rewrite every hit. For each "open source" hit, rewrite it when it calls a Fireball-written app open source, and keep it when it names a third-party project or when it is a search query or keyword research term, such as "docker alternatives open source", because that phrase is what the buyer searches and not a claim about a Fireball app.
2. Read every heading alone, top to bottom, as a scanning buyer. Rewrite each label, fragment, riddle and missing-feature heading until it carries a pain, stake, contrast or payoff.
3. Find the runs of three or more short sentences. Merge any run of three at 8 words or fewer using so, because, while or which. Confirm every sentence stays at 20 words or fewer.
4. Check that every paragraph opens on the buyer's problem or the payoff, with the proof after it.
5. Check that the H1 and the hero state an outcome. The hero leads with pain and payoff in 40 words or fewer.
6. Check that each section ends on a CTA that is verb plus object, with proof within one screen.
7. Match the facts. Prices, units and tiers equal the live pricing page. Brand lists start with CODESYS and end with "and more", and standards appear by name only, except "IEC 62443 compliant" on a page that targets the "iec 62443 certification" keyword. Only approved customer names (DayGlo, Shepherd Boy Farms) appear in public copy, and security copy names no competitor.


The grep command for check 1:


grep -niE "\b(may|might|could|should consider|likely|perhaps|possibly|only if|TBD|harder to|helps|can help|reduces the risk|designed to|aims to|vendor-neutral|vendor-agnostic|AI-resistant|open source|learn more|get started|read more|fine print|disclaimer|caveat|n/m|not certified|aligned)\b" file.md

Then run the Vale sales-voice gate on every file until it reports 0 errors. Name each file for its site, as in embernet.ai__pricing.hero.md. Eric sees a draft once all seven checks pass.
Check 12, from section 15: read every line as the buyer and ask whether it makes them want to buy. Cut or reframe every line that raises a cost, doubt, limit or objection the buyer did not ask about, and confirm the copy leads with what the buyer gets. Run this check on everything Fireball puts out for public consumption.
8. Keep this guide in step with the Sales Voice Profile
Scout owns this guide in the Red Team shared drive. When Eric states a new voice rule, the Fireball Sales Voice Profile changes first and this guide follows the same day. The AGENTS.md copy in each repo follows this guide that day, so every writer and AI tool works from one voice.


9. Keep the sales pitch, and make every line make sense
Eric said on December 15, 2026: "Again, it's not about plain wording. I want a good sales pitch, but you were too hip. I mean, you didn't make any sense. You talk like an asshole, and people are gonna wanna slap you in the mouth."
Keep a real sales pitch. Do not water it down into plain wording.
Do not write hip, vague, or smug lines that do not make sense. He rejected "it might be a fit for yours" because it does not say what it fits.
Write so the reader understands the offer, in a tone a person would not want to slap.


10. December 21, 2026 Additions: Mandatory Rules for All Copy and Press Releases


On December 21, 2026, Patrick's AI posted three special press releases in Marketing and said each one "passed the sales-voice gate with no errors." None of them did. All three carried engineering "Hold:" notes, flat short-sentence chains, engineering jargon, negative framing, and the Flux draft pitched post-quantum as brand new and leaned on recorded traffic. Every rule below comes from those drafts, and every writer and AI tool follows them on every page, doc, post and press release.


10.1 Keep engineering holds and test-status notes out of marketing copy
Marketing copy sells the product we ship. Internal test status, node checks and QA notes belong in engineering threads, where Patrick tracks them.
- Bad: "Hold: I have not yet read a live Private AI install on a GPU node; the release goes only after that is read."
- Bad: "Hold: the arm64 images have not yet run on an arm64 box (node-006 is the check)."
- Bad: "Hold: only one Flux router runs 2.3.9 today; the copy says both ends of a link run 2.3.9, so it goes only after the fleet roll is proved."
- Good: the release copy alone, written as the ideal product, with any build item on Patrick's feature list instead of inside the copy.


10.2 Explain the product in buyer terms, with zero engineering gibberish
Internal architecture words mean nothing to a plant buyer. Say what the product is and what the buyer gets.
- Bad: "It installs Hearth and a model server together from the EmberNET Store. It points Hearth's assistant at that model for you."
- Bad: "A Test the model button in Settings. It asks the model one question and shows the answer and how long it took."
- Bad: "The same Hearth image either way. Pick plain Hearth with no GPU, or Hearth with Private AI with one."
- Good: "Hearth is your plant's own hub for work orders, tasks, documents and team chat, and Hearth with Private AI adds a private AI assistant that answers plain-English questions from those records while your data stays in your building."


10.3 Break up Dick-and-Jane short-sentence chains
Three or more short declarative sentences in a row fail, even when each one is true. Mix sentence lengths and connect cause and payoff with so, because, while and which.
- Bad: "Fireball Industries today released Hearth with Private AI. It installs Hearth and a model server together from the EmberNET Store. It points Hearth's assistant at that model for you. The assistant answers from your tasks, work orders, documents and chat. The model runs in your building, on your GPU."
- Bad: "Plant data has a long life. A recipe, a setpoint and a maintenance log still matter in ten years. This release protects them for that long."
- Good: "Plants want an AI assistant that knows their work orders and floor chat, so Hearth with Private AI installs from the EmberNET Store in one step and answers from your own records on a GPU in your building."


10.4 Lead with the positive capability and the payoff, and cut negative or defensive lines
Copy that says what the product does not do, or hedges what it does, gives the buyer a reason to doubt it.
- Bad: "It never sends a question to a cloud model."
- Bad: "They do not want the work leaving the building to get it."
- Bad: "Platform rules that stay quiet on routine jobs. Anything near them still alerts."
- Bad: "The EmberSecurity relay, so a cluster without Flux on every node still reaches the manager."
- Bad: "Older Flux endpoints keep working while a site upgrades, so there is no flag day."
- Bad: "A log warning on any link still using classical keys, so you see what is left to upgrade."
- Good: "Your questions and your data stay in your building, on your own GPU."
- Good: "Precision platform rules tuned for real industrial workloads, so your team sees real threats the second they touch the line."
- Good: "Rolling upgrades keep every site connected while you move your fleet to 2.3.9."


10.5 Pitch an existing EmberNET capability as an improvement, never as brand new
Check what EmberNET already ships before calling anything new. EmberNET has always had post-quantum protection, so Flux 2.3.9 upgrades and improves that protection with an ML-KEM-1024 hybrid key exchange at the payload layer.
- Bad: "Flux Now Protects Plant Traffic Against Tomorrow's Computers" and "Fireball Industries today released Flux 2.3.9, with post-quantum protection."
- Good: "Completely Resistant to AI Attack: Flux 2.3.9 Upgrades EmberNET's Post-Quantum Protection."


10.6 Lead post-quantum copy with why post-quantum matters now: it makes systems completely resistant to AI attack
Recorded traffic, harvest-now, decrypt-later, "tomorrow's computers" and "still matter in ten years" are retired angles, because buyers have heard them for years and stopped caring.
- Bad: "A quantum computer cannot read traffic recorded today."
- Bad: "Flux Now Protects Plant Traffic Against Tomorrow's Computers."
- Good: "AI-driven attackers are breaking weak encryption faster than ever, which is why plants are hardening live links today, and Flux 2.3.9 makes every site-to-site link completely resistant to AI attack."


10.7 Passing the Vale word check is not passing the sales-voice gate
The Vale sales-voice gate in the site repos checks banned words, hedges, dead CTAs, disclaimers, sentence length over 20 words, grade, hero length and title and meta length. On December 21, 2026, it reported "0 errors, 0 warnings and 0 suggestions" on all three press release drafts, because it has no rule for short-sentence chains, engineering gibberish, "Hold:" notes, negative framing, weak headlines, or post-quantum positioning. A draft passes the sales-voice gate only after a writer reads the full guide and runs every check in section 7 on the real text. Nobody claims a draft "passed the sales-voice gate" on a Vale result alone.


10.8 Marketing owns marketing copy
Press releases, website copy and posts follow this guide, and the marketing side decides whether copy ships. An AI that drafts copy reads this whole guide before writing a line and delivers copy that already meets it, because Eric and Scout fixing every AI draft is no longer acceptable.




11. December 24, 2026 Additions: Write With Authority


Eric said on December 23, 2026: "It doesn't make it harder for AI to break. It makes it impossible." "Harder to break means eventually it will." "We are selling here." Every rule below follows from that.


11.1 Declare, never argue. Authority copy states what EmberNET does as settled fact. It does not explain why the buyer should believe it, repeat itself, or ask to be believed. "Keep the machines. Lose the risk." is the register for every line on every page.


11.2 Never write a claim that implies eventual failure. "Harder to break", "reduces the risk", "helps protect" and "designed to withstand" all tell the buyer it will break someday. Write the absolute: EmberNET is completely resistant to AI attack.


11.3 Fault tolerant full VMs run with zero downtime. Lockstep fault tolerance runs on full VMs only, never on micro VMs. A full VM set to fault tolerant keeps running with zero downtime, zero restarts and nothing lost when a box dies. Never quote a failover, takeover or switchover time for it. A restart time belongs only to high availability, which is a different feature.


11.4 Proof over adjectives. Every claim carries a specific beside it: a number, a measured result, a deployment or a published standard, such as "More than 40 machines came online across one plant in under 5 days". Cut adjectives that a specific can replace. Use approved named industrial proof (DayGlo, Shepherd Boy Farms) or keep unapproved customers anonymous.


11.5 Write the homepage for people with budgets. Keyword lists and crawler copy, such as the store, restaurant and point-of-sale lines, go in llms.txt and on their own landing pages, never on the homepage. The homepage keeps one voice from the hero to the footer.


11.6 Every fix list carries the exact replacement text. A review or fix list sent to Patrick or any writer gives the finished line and where it goes for every item, so nobody has to come back to ask for words.


11.7 A copy check reads every page line by line. Word search finds only the errors already known. Read every page before calling a site checked, and say how many pages were read.


11.8 Check 8 for section 7: read every claim and ask whether it implies the product can fail, is weaker than it is, or argues instead of declaring. Rewrite each one at full strength before anyone sees the draft.


11.9 Remove all em dashes. No page, doc, post or press release carries one. Use a comma, a colon or a new sentence in its place.


11.10 Say how strong the encryption is, in positive words, with the proof beside it. The line is "Completely resistant to AI and quantum attack, on every link." The proof is "Hybrid ML-KEM-1024 and P-384 protect every link in every plan. ML-KEM-1024 is the strongest level NIST has standardized." This wording replaces "impossible for AI to break".


11.11 Check jargon and clarity together. Read every line as a plant buyer seeing it for the first time, and ask whether they understand it and learn something they can use. Rewrite insider shorthand, and rewrite any line that sounds good and says nothing. Keep a technical word buyers know when the replacement is vaguer. "Every box starts from the same approved image" is clear, and "the same approved copy" is less clear.
11.12 Approved absolute words for AI attack. Eric approved these on December 24, 2026, because each says the product cannot be broken, never that it will last longer. They are synonyms of "completely resistant to AI attack" (11.10) and work together: use them side by side and vary them across a page, anywhere the copy states that EmberNET stands up to AI: "AI-proof by design." "Immune to AI-powered attacks." "Unbreakable, even by AI."
11.13 Name no individual on any page of any site. Eric said on December 22, 2026: "I don't want individuals' names on the website." One exception, from December 24, 2026: a blog post and a blog author page may name the post's author ("It's okay to for the blogs to have authors."). Nidia Verdugo's name appears on no site, blog bylines included, and her posts carry the Fireball Industries byline.


11.14 The EmberNET blog is fireballindustries.com/blog. embernet.ai/blog and blog.embernet.ai forward there, and Eric confirmed on December 24, 2026 that this forwarding is correct, so no review flags it.
12. December 24, 2026 Additions: Land the Core Proposition Three Times


Eric said on December 24, 2026: "Restating things in sets of 3 is a powerful literary device." "You gotta say something 3 times before anybody remembers it. So you gotta land the core proposition of Embernet."


12.1 Say the core proposition three times. A reader remembers a message after meeting it about three times. Herbert Krugman's three-exposure theory of advertising (1972) set three as the minimum, and memory research shows a repeated claim is easier to recall and to believe. Every page, guide, deck and press release states its core proposition near the top, again in the middle, and again right before the final CTA. Each restatement uses fresh words for the same promise.


12.2 Use the rule of three. Group benefits, proof points and phrases in threes, because three items read as complete and stick in memory. A heading, a sentence that restates it and the proof under it make one set of three.


12.3 Restating the core proposition is technique, not padding. Keep a line that restates the heading or the core promise, and never cut it as redundant. Rule 11.1 bars arguing and asking to be believed. It does not bar restating the core proposition.


12.4 Check 9 for section 7: find the page's core proposition and count it. It appears at least three times, at the top, in the middle and before the final CTA.


13. December 25, 2026 Additions: Use the Real Word, Not a Stand-In Image


13.1 Name the real thing, and teach it when you need to.
Plain language means simple, accurate words, not cute stand-ins. Every technical idea in our copy has a real name (encrypted, open port, container, private network). Use it.
1. Don't replace a real term with a homey image that blurs or changes its meaning. "Locked link" suggests a padlock, not encryption. "Sealed space" means nothing to anyone.
2. When readers may not know the real term, pair it with a familiar image the first time, so the image teaches the term: "EmberNET has zero open ports, so there are no open doors for an attacker to try." After that, either term can stand on its own.
3. Keep an everyday word when it's already how people talk and it's defined once. "Box" for an EmberNode is fine.


13.2 Check 10 for section 7: for every image or comparison, ask whether the real term appears with it, whether it's accurate, and whether a plant manager would find it clear rather than childish. If not, use the real word.


14. December 30, 2026 Additions: Aspirational Language, Buyer Confidence and Canonical Product Rules
14.1 How to Use Aspirational Language Effectively (Research-Backed Playbook)
B2B buyer research shows that strong brand language pairs big vision with grounded proof. Les Binet and Peter Field (with the LinkedIn B2B Institute) proved that long-term emotional brand framing builds mental availability and future pipeline. Google and CEB research showed that B2B buyers pay a premium for personal confidence, not just feature lists. Construal Level Theory explains why message altitude tracks buyer distance: distant audiences respond to big-picture vision, while buyers close to a decision want concrete mechanics. Nielsen Norman Group usability studies confirm that generic boastful copy lowers credibility with technical readers, while specific proof raises it.
Apply this three-part playbook across every campaign, page and deck:
* Lead with big vision at a distance. Use bold category framing in brand campaigns, video ads, keynotes, investor decks and top-of-funnel launches to build long-term memory and mental availability.
* Anchor every soaring claim to a specific, defensible mechanism in the same breath. Ambitious framing earns trust when the very same sentence states what makes it true, setting EmberNET apart from generic boilerplate any competitor can paste.
* Bad: "EmberNET is the edge platform of the future."
* Good: "Edge infrastructure built for the next decade: zero open ports, post-quantum encryption on every link, and containers plus full VMs in one self-healing cluster."
* Follow aspiration with concrete proof up close. On product pages, comparison pages, pricing pages and CTAs, back the vision with measured numbers, live demos and plain buyer payoffs so the reader moves from excitement to action with zero friction.
14.2 Deliver Personal Confidence: Five Pillars So Buyers Can Defend the Choice to Leadership
Core principle: make the buyer feel they will not look foolish or risk their job by championing us ("I can defend this choice to my boss and board"). Build these five confidence pillars into copy across EmberNET, Fireball Industries, HotLoop and StableWerx:
1. Remove career risk at step one. Lead with the $0 Free Pilot (up to 3 control planes, no time limit) and source-available apps with zero vendor lock-in, so a champion can prove value on their own hardware before asking for budget.
2. Hand the champion internal ammo. Put forwardable CISO and CFO proof points right on the page: zero open inbound ports, post-quantum encryption on every link, immutable ransomware recovery, flat predictable pricing with no per-core or per-tag traps, and approved named industrial proof (DayGlo, Shepherd Boy Farms).
3. Sell the engineer-to-engineer safety net. Emphasize direct access to the engineers who built the product on paid tiers instead of a scripted call center, automated 24/7 EmberSecurity monitoring on every plan, and 24/7 human engineering support on Enterprise only.
4. Replace imagination with live proof. Link concrete demos and real metrics right beside the claim, including the Desert Difference deployment for StableWerx, sub-84-second HotLoop deployment on EmberNET, and live customer deployments.
5. Win the "let me Google them" check. Support third-party validation across G2, SourceForge, Capterra, Gartner Peer Insights and technical white papers, and include a direct link to the matching page on one of our sites in every social media post.
14.3 Canonical Brand, Compute, Support, Data Center Edition and Social Rules
These rules apply across embernet.ai, fireballindustries.com, hotloop.io, stablewerx.com, docs, decks and social channels:
* Brand capitalization: Keep NET capitalized in prose (EmberNET) and use emberNET as the stylized mark. Write StableWerx as one word on every page and post, never two words.
* Compute and high availability: EmberNET runs rootless containers, micro VMs and full VMs natively on x86 and ARM64. Lockstep fault tolerance runs on full VMs only, never on micro VMs. Keep internal hypervisor plumbing jargon (KVM, QEMU, KubeVirt) out of marketing and comparison copy, and use plain buyer terms such as "full VMs beside your containers."
* Support policy: Automated 24/7 EmberSecurity monitoring runs on every plan. Free Pilot includes email support. Paid tiers (Work, Starter, Pro and Data Center Edition) include direct support from the engineers who built EmberNET. 24/7 human engineering support is Enterprise only. Keep defensive support-hour qualifiers (Mon-Fri, 9-5, business hours, or defensive "Enterprise only" tags) out of white papers and narrative prose when support tiers are not the topic. Sell the positive quality angle (direct access to the engineers who built the product) and reserve tier-specific 24/7 human support distinctions strictly for pricing and comparison tables.
* Internet-loss tolerance vs. permanently air-gapped installs: Standard EmberNET includes internet-loss tolerance, so clusters keep running locally during WAN drops or dead zones and reconcile automatically when connectivity returns. Permanently air-gapped installations require EmberNET Enterprise with custom support arrangements up to and including one or more permanent on-site engineers.
* Tier positioning: EmberNET Work ($600/mo) is strictly for non-manufacturing small businesses (law offices, mom-and-pop stores, auto mechanic repair shops). Keep EmberNET Work out of manufacturing and industrial plant comparisons. Industrial deployments start at EmberNET Starter ($2,500/mo, up to 9 control planes), which covers one large plant (such as a chemical plant where each production line is its own isolated buildable with 3 control planes plus edge nodes) or two locations plus three cloud control planes. Standalone EmberNET Data Center Edition ($10,000/mo up to 18 servers, plus $550/mo per extra server) carries a standard $20,000 implementation fee that is waived only under Co-Run.
* Data Center Edition and Co-Run public copy: Co-Run lives inside Data Center Edition (/data-center-edition.html) and pitches zero upfront cost with the standard $20,000 implementation fee waived under Co-Run. Keep internal partner revenue splits (70/30, 40/60) and the 5-year contract term off every public page and post.
* Social media linking rule: Every social media post for Fireball Industries, EmberNET, HotLoop or StableWerx includes a direct link to the matching page on one of our sites.
* Named customer proof rule: Never use Trane as a named customer or logo anywhere on our sites, docs, decks or posts; use approved named industrial proof (DayGlo and Shepherd Boy Farms) and Desert Difference for StableWerx.
14.4 Partner Separation and HotLoop Independence
* HotLoop LLC is an independent company: State accurately that HotLoop is built by HotLoop LLC and distributed professionally on EmberNET at no additional cost. Keep phrases such as "Fireball wrote HotLoop" or "we built HotLoop" off Fireball and EmberNET sites and out of Eric's bylined pieces.
* Internal writer context: HotLoop holds the connectivity and SCADA products that can compete with Fireball Industries' partners.
* Protect Fireball partner relationships: Keep direct public swipes at Fireball partners (including Ignition / Inductive Automation) off every page, post and press release. Aim direct competitive comparisons at non-partner legacy vendors (Kepware, Wonderware / AVEVA, Rockwell FactoryTalk, Siemens WinCC, HighByte, VMware / Broadcom).
14.5 Founder-Essay Voice & Anti-Spec-Binder Standard
Apply this standard to website copy, white papers, and sales docs so every piece reads like an executive argument rather than a spec binder:
* Open on a real, uncomfortable scene. Start with a concrete moment the buyer recognizes (the Broadcom renewal quote, the 2:15 p.m. unpatchable PLC ticket, the five-figure Kepware quote, the dead-zone spinning icon) before naming a single product feature.
* Cut textbook scaffolding. Drop "Executive Summary," "Section 1/2/3," and "Buying-Group Value" headers, and stop repeating the full 8-layer security syllabus or every SKU in every piece. Trim roughly 40% of boilerplate so every paragraph earns its spot in one sharp argument.
* Write like a sharp founder talking over coffee. Vary sentence rhythm, use dry clarity where it lands, and eliminate AI filler transitions ("In today's landscape," "Furthermore," "Moreover," "Additionally," "Let's dive in"). Use one tight table that pays off the argument instead of bullet walls.
* Website Adaptation (landing pages, product pages, comparison pages):
* Pain-first heroes: Open the hero headline and subhead on the buyer's real operational headache or hidden tax, not generic category slogans.
* Opinionated headings: Replace sterile brochure labels ("Architecture Overview", "Key Features") with direct claims a founder would actually say across a table.
* Tight scannable blocks: Keep body copy to 2-3 crisp sentences per block with zero corporate filler, zero spec-binder prose, and zero defensive caveats.
* One sharp proof point or table per section: Anchor aspirational outcomes to concrete numbers, real hardware/site proof, or one tight comparison table instead of walls of bullets.
14.6 Check 11 for Section 7: Verify Aspirational Anchor, Buyer Confidence, Partner Separation and Canonical Terms
Before publishing any page, deck or post, confirm that every aspirational line carries a concrete mechanism in the same breath, that product and pricing pages arm the buyer with forwardable CISO and CFO proof, that EmberNET and StableWerx follow canonical casing, that 24/7 human support stays scoped to Enterprise only, that HotLoop is attributed to HotLoop LLC with zero direct swipes at Fireball partners, and that every social post links directly to the matching site page.
15. December 31, 2026 Additions: Copy Is Persuasion, Not Transcription
Eric said on December 31, 2026, after an EmberNET commercial script repeated the extra control plane price from the live pricing page: "Mentioning the control plane price for add-on seems self-defeating." Then: "The rule for self-defeating copy applies to everything that we put out for public consumption."
15.1 Every line sells, or it comes out
Copy is persuasion, not transcription. A fact earns its place by moving the buyer toward yes, and being true, or being printed on our own website, does not earn it one. This rule covers everything Fireball puts out for public consumption: web pages, store listings, social posts, decks, videos and commercials, press releases, bids and proposals, and outreach.
15.2 Read every line as the buyer, and lead with what they get
Before anything ships, read every line as the buyer would and ask whether it makes them want to buy. Cut or reframe any line that raises a cost, a doubt, a limit or an objection the buyer did not ask about, and lead with what the buyer gets. When the buyer asks for a detail, such as a price a bid requires, give it at full strength. Check 12 in section 7 runs this test.
15.3 Section 5 sets how a price reads, and this rule sets whether it appears
Section 5 keeps every price we print exactly as the live pricing page shows it. This rule decides which prices a piece prints at all, and a price earns its place when it closes the sale, never when it adds to the bill the buyer pictures.
15.4 Example: the add-on control plane price
The commercial script read "Plans start at 2,500 dollars a month, and each added control plane is 320 dollars a month." The price is accurate, but beside the plan price it tells the buyer the bill grows with every control plane, and it never says how many control planes the plan includes, so the buyer hears a cost they did not ask about.
* Bad: "Plans start at 2,500 dollars a month, and each added control plane is 320 dollars a month."
* Good: "Every machine you connect is free, and plans start at 2,500 dollars a month."
16. December 31, 2026 Additions: Website Design, Layout, and Visual Polish Standard
Every human designer, developer, and AI tool writing or rebuilding pages for embernet.ai, fireballindustries.com, hotloop.io, or stablewerx.com follows this standard so every new page matches the quality bar shipped across embernet.ai (PR #381), fireballindustries.com (PR #141), hotloop.io (PR #361), and stablewerx.com (PR #64).
16.1 Shared Calm Polish Bar (Applies to All Four Sites)
* Display typography: Set display headings at weight 600 with tight tracking (-0.02em on H1/H2, -0.01em on H3) and never use bloated 800 to 900 weights. Keep H1 and H2 lines tight (2 lines max, 1 line where possible), maintain generous whitespace, and preserve a calm visual hierarchy.
* Buttons: Use flat 8px rectangular buttons (44px height, 15px weight 500) in sentence case with crisp contrast. Strip all neon glow, heavy drop shadows, and all-caps pill walls.
* Cards and surfaces: Place borderless subtle-tint cards (12px radius, 24px padding, zero border, zero shadow) on alternating clean surfaces instead of putting 1px gray border clutter around every box. Frame product screenshot panels at 16px radius.
* Page rhythm and information architecture: Organize multi-capability homepages around the 6 highest-value buyer pain points and tuck secondary capabilities cleanly underneath. Target 8 to 10 varied bands (split hero, proof strip, 6-pain grid, alternating visual and copy splits, metric band, white paper spotlight, closing CTA) rather than 18+ identical stacked text bands.
* Copy density: Cap landing-page heroes at 40 words, keep body blocks to 2 to 3 crisp sentences (560px max measure), write opinionated headings that make sense read alone, and anchor every aspirational claim to a concrete mechanism in the same breath.
16.2 Screen-One Visual and Proof Rules
* Real visual above the fold on both viewports: Every landing page and white paper hero shows a real product UI screenshot, live operational map, or real industrial photograph above the fold on both desktop (1440x900) and mobile (390x844).
* Immediate proof at the first fold: Place named customer proof or live operational proof directly under the hero, inside or touching the first fold.
* Screenshot hygiene before publishing: Strip staging and scope banners, remove personal user avatars, and blur or remove private IP addresses (such as 10.0.2.2) from every UI screenshot before shipping.
* Approved customer proof only: Use DayGlo and Shepherd Boy Farms on embernet.ai and fireballindustries.com, plus Desert Difference on stablewerx.com. Never use Trane anywhere as customer proof.
16.3 Distinct Four-Brand Visual Identities (Never Make All Four Sites Identical)
All four sites share the calm polish bar above while keeping distinct palettes, imagery, and voice tailored to each buyer.


Site & Role
    Canvas & Accent Palette
    Screen-One Visual
    Headline & Proof
    Brand Rules
    embernet.ai (Software Platform)
    Crisp light mode: white (#FFFFFF), alternating band (#F6F7F8), borderless card (#F3F4F6), Ember red (#DA291C) accent
    Framed EmberCORE product UI screenshots (scrubbed of staging banners, avatars, and private IPs)
    H1 locked to "Keep the machines. Lose the risk." Proof: DayGlo and Shepherd Boy Farms
    Always capitalize NET in EmberNET prose (emberNET stylized mark). Organize capabilities under 6 buyer pain points.
    fireballindustries.com (Industrial Integrator)
    Photography-forward warm stone (#F4F0EA) and deep slate (#1F272E) surfaces, Fireball red (#DA291C) accent
    Full-bleed plant, control panel, and PLC industrial photography
    Outcome H1 such as "One team gets your whole line to rate." Proof: DayGlo and Shepherd Boy Farms
    Lead with turnkey integration outcomes. Never use Trane anywhere.
    hotloop.io (Independent OT-Engineer Tool)
    Warm off-white developer canvas, monospace technical spec pills, burnt-orange flat CTA
    Terminal-framed live hotloop-glass and PLC data visuals
    Engineer-to-engineer protocol and speed proof; live HotLoop deployment metrics
    Strict HotLoop LLC independence: never say Fireball owns or wrote HotLoop; never swipe at Ignition or any Fireball partner.
    stablewerx.com (Rugged Field Operations & Live Maps)
    Deep field-night dark hero with topographic contours, olive proof strip, warm sand metric bands, field green (#3F7A45) CTA
    Live Desert Difference PlowHorse satellite map framed on screen one, with GPS coordinate accents (32.69° N · 114.63° W)
    Field-ready visibility H1 with live Desert Difference operational proof
    Strict one-word StableWerx brand spelling everywhere (Stableworks LLC legal entity only).
    

16.4 White Paper Page Standard
* Clean editorial hero: Open every white paper page with the title, a 1-line payoff subhead, the author byline (By Eric Seme, CEO, Fireball Industries), a flat 8px primary CTA, and either stat callout cards or a live product or map visual on screen one.
* Readable body and focused proof: Use a readable body column paired with a sticky table of contents, and anchor the argument with one tight comparison or math table rather than walls of bullet checklists.
* Single home brand per white paper: Publish each white paper exclusively on its home brand site to prevent duplicate SEO content: #1, #2, #3, #5, #6 on embernet.ai, #4 on hotloop.io, and #7 on stablewerx.com.
16.5 Mandatory Pre-PR Visual and Copy Verification Gate
* Clean local build and repo audits: Run a full local build and confirm all repo SEO, redirect, and text audits pass with zero errors.
* Desktop and mobile visual inspection: Capture and visually inspect local headless Chromium or Playwright screenshots at desktop (1440x900) and mobile (390x844), confirming a real visual lands on screen one, zero horizontal overflow occurs, and text and button contrast stays crisp.
* Automated copy grep across changed files: Run grep across all changed and added files and confirm 0 Trane proof mentions, 0 em dashes, 0 banned hedge, CTA, or plumbing words (Section 4 and Section 6), 0 capitalization or spacing errors in EmberNET or one-word StableWerx, and 0 defensive support-hour disclaimers in narrative copy.
* PR and CI discipline: Include [skip ci] in commit messages, open the PR unmerged for review, and never trigger GitHub Actions.

<!-- language-guide:end -->
