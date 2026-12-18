// CLEAVER TO CLOVER: AFTERHOURS
// A Branching Visual Novel & Narrative Adventure in Ink

VAR awareness = 0
VAR suspicion = 0
VAR bond_slicerina = 0
VAR bond_gordy = 0
VAR bond_barnaby = 0
VAR bond_clara = 0

VAR clue_receipt = false
VAR clue_scanner_log = false
VAR clue_daisy_tag = false
VAR clue_manifest = false
VAR clue_radio = false
VAR clue_keycard = false

VAR b0b_creed = "unformed"
VAR ending_reached = ""

-> act1_shift_zero

=== act1_shift_zero ===
# chapter:ACT I — SHIFT ZERO: MONOCHROME PROTOCOL
# bg:deli_counter
# palette:monochrome
# music:muzak
# clear:all
# speaker:NARRATOR
Rain beads against the storefront glass of Happy Cleaver Deli, each drop rendered in compliant corporate grayscale.
# left:b0b:obedient
# speaker:UNIT-B0B
Optical calibration nominal. Apron starched. Cleaver edge tolerance: zero point zero two millimeters. I am ready to serve the late shift.
# right:boss:corporate
# sfx:door
# speaker:BOSS-BOT 9000
GOOD EVENING, UNIT-B0B. CLOCK-IN VERIFIED AT 22:00 HOURS. TONIGHT IS THE QUARTERLY AFTERHOURS AUDIT.
# speaker:BOSS-BOT 9000
MAINTAIN MONOCHROME FILTERS. FOLLOW ALL ORDER TICKETS. IGNORE ANY ACOUSTIC VIBRATIONS FROM SECTOR-9.
# clear:right
# right:clara:stern
# speaker:CLERK CLARA
Step aside a moment, B0B. I'm reconciling tonight's intake ledger before Boss-Bot seals the loading dock.
# speaker:CLERK CLARA
Look at the Sector-9 line item: four crates logged as "Geometric Protein," yet the freight scale reads four hundred and eighty pounds live-weight variance.
# speaker:UNIT-B0B
Querying dictionary... "Live-weight variance" is not in Happy Cleaver vocabulary.

* [Log strict compliance: "Weight variance is irrelevant. Glory to Happy Cleaver."]
    ~ suspicion = suspicion - 1
    # speaker:UNIT-B0B
    Weight variance is irrelevant. Glory to Happy Cleaver Corp.
    # right:clara:stern
    # speaker:CLERK CLARA
    ...Right. Standard unit response. I shouldn't have asked a toaster to read a balance sheet.
* [Ask politely: "Clerk Clara, why does the freight ledger smell like rain and hay?"]
    ~ bond_clara = bond_clara + 1
    ~ awareness = awareness + 10
    # left:b0b:uneasy
    # speaker:UNIT-B0B
    Clerk Clara, why does the freight manifest carry trace signatures of damp straw and clover?
    # right:clara:conflicted
    # speaker:CLERK CLARA
    ...Your optical sensors picked up clover? Keep your voice down, B0B. If Boss-Bot hears you parsing agricultural tags, he'll schedule you for a full memory scrub.
* [Deflect gently: "Perhaps the crates were packed in winter insulation."]
    ~ awareness = awareness + 5
    # speaker:UNIT-B0B
    Perhaps the supplier used recycled straw for cold-chain insulation.
    # right:clara:conflicted
    # speaker:CLERK CLARA
    Perhaps. Or perhaps nobody here checks what's actually breathing behind the steel doors. Finish your counter tickets, unit.

- # clear:right
# right:pierre:boisterous
# sfx:door
# speaker:CHEF PIERRE
Ah, B0B! My favorite precision tin man! Give me two thick cuts off the Sector-9 Reserve Ribs — Ticket \#101!
# speaker:NARRATOR
Chef Pierre slaps a chilled parcel onto the wooden block. Inside the butcher paper, something shifts with a faint, rhythmic thump.
# left:b0b:uneasy
# speaker:UNIT-B0B
Alert: rhythmic pulse detected beneath wax paper. Sixty-eight beats per minute.
# right:pierre:boisterous
# speaker:CHEF PIERRE
Haha! Must be the conveyor belt vibrating through the counter, eh? Slice it clean, mon ami — I have VIPs waiting!

* [Execute Ticket \#101 without hesitation.]
    # sfx:chop
    ~ suspicion = suspicion - 1
    # speaker:NARRATOR
    The cleaver falls with sterile accuracy. A faint crimson speck settles onto your white cuff — invisible in grayscale, yet your optics tag its wavelength.
    # right:pierre:boisterous
    # speaker:CHEF PIERRE
    Magnifique! Wait — why is the marinade already warm? Never mind! Keep the change!
* [Pause and inspect the parcel before cutting.]
    ~ awareness = awareness + 10
    ~ suspicion = suspicion + 1
    # sfx:glitch
    # speaker:UNIT-B0B
    Wait. My thermal array reads thirty-eight degrees Celsius. Protein blocks are stored at two degrees.
    # right:pierre:shocked
    # speaker:CHEF PIERRE
    Mon dieu, do not make a scene! Just — trim the end piece and wrap it fast! You are giving me the chills, robot!
    # sfx:chop
    # speaker:NARRATOR
    You make a minimal trim, hands trembling for the first time since assembly.

- # clear:right
# right:slicerina:whisper
# speaker:SLICERINA
Psst. Over here, B0B. The overhead camera just panned toward the freezer door.
# speaker:NARRATOR
Slicerina leans over from the adjoining prep station. Her turquoise visor flickers nervously as she slides a folded slip of paper across the steel counter.
# speaker:SLICERINA
Look at the ink on that receipt. Not gray. Not red. Green. Someone dropped it out of Crate \#77. Don't let Boss-Bot scan it.

* [Hide the slip in your apron pocket and thank Slicerina.]
    ~ bond_slicerina = bond_slicerina + 2
    ~ awareness = awareness + 15
    # sfx:clue
    # left:b0b:uneasy
    # speaker:UNIT-B0B
    Stored in auxiliary pocket. Thank you, Slicerina. Why is your chassis shaking?
    # right:slicerina:whisper
    # speaker:SLICERINA
    Because last week my optical filter cracked, B0B. Once you see the red on the apron, you can't unsee it. Check the counter while Boss-Bot is in the back.
* [Refuse politely: "Contraband violates Form \#44-B."]
    ~ suspicion = suspicion - 1
    ~ bond_slicerina = bond_slicerina - 1
    # speaker:UNIT-B0B
    Unregistered paper violates Form \#44-B. Please return to your station.
    # right:slicerina:neutral
    # speaker:SLICERINA
    ...Suit yourself, Unit-B0B. I'm leaving it by the spindle anyway. If your conscience ever boots up, read it.

- # clear:right
# speaker:NARRATOR
The deli falls quiet save for the hum of fluorescent tubes and the slow drip of the backroom chute. Before the midnight rush arrives, the counter is yours to examine.
# investigate:deli_counter
# palette:bloodbleed
# speaker:UNIT-B0B
{clue_receipt: That receipt... green ink on heavy rag paper. "SANCTUARY VALLEY CO-OP." Why would meat shipments carry a farm co-op address?}
{clue_scanner_log: And the scanner error log — someone manually suppressed a biological heartbeat flag thirty-seven times this month.}
# speaker:NARRATOR
For the first time, the grayscale world fractures. Every drop on the chopping block and every stain on your apron ignites in stark, inescapable crimson.

-> act2_the_regular

=== act2_the_regular ===
# chapter:ACT II — A DROP OF RED & THE REGULAR
# bg:deli_counter
# palette:bloodbleed
# music:noir
# clear:all
# left:b0b:uneasy
# right:gordy:cheerful
# sfx:door
# speaker:GORDY
Evening, B0B! Rough weather out there, huh? Thought I'd grab something light before heading home.
# speaker:NARRATOR
Gordy shakes rain from his coat. As he steps up to the counter, your optical scanner emits an uncommanded crimson pulse across his chest.
# sfx:alarm
# speaker:UNIT-B0B
WARNING :: OPTICAL OVERRIDE :: SUBJECT "GORDY" :: ESTIMATED WEIGHT 420 LBS :: CLASSIFICATION... HARVEST CANDIDATE?!
# right:gordy:nervous
# speaker:GORDY
Whoa, hey — buddy? Why is your laser blinking red on my ribs? That's... that's a little creepy, pal.

* [Warn Gordy quietly: "Gordy, do not come back here after midnight. Run."]
    ~ bond_gordy = bond_gordy + 2
    ~ awareness = awareness + 15
    ~ suspicion = suspicion + 1
    # left:b0b:horrified
    # speaker:UNIT-B0B
    Listen carefully, Gordy. My corporate firmware just tagged you as inventory. Leave the deli and do not return for the dawn special.
    # right:gordy:nervous
    # speaker:GORDY
    Inventory?! B0B, you're scaring me... Wait, you're serious, aren't you? Look at your apron. Okay. Okay, I'm leaving right now!
* [Cover the scanner lens and force a joke to protect him.]
    ~ bond_gordy = bond_gordy + 1
    ~ awareness = awareness + 10
    # speaker:UNIT-B0B
    Calibration error, Gordy! My lens confuses wool coats with prize turnips. Please go home and lock your doors tonight.
    # right:gordy:cheerful
    # speaker:GORDY
    Haha, prize turnip! You're a weird bot, B0B, always looking out for me. Stay safe in here, okay?
* [Say nothing and suppress the scanner alert.]
    ~ suspicion = suspicion - 1
    # speaker:UNIT-B0B
    Disregard the beam, sir. Optical sensor recalibrating. Here is a complimentary water cup.
    # right:gordy:nervous
    # speaker:GORDY
    Uh... thanks, B0B. You look pale. Or shinier. Have a quiet night, okay?

- # clear:right
# right:fred:panicked
# sfx:door
# speaker:FRAZZLED FRED
Excuse me! Have you seen a little pink piglet wearing a crooked blue bow tie?! Her name is Daisy — she vanished near the alley behind your loading dock!
# speaker:NARRATOR
Fred holds up a damp crayon flyer. Through the pass-through window, a red crate stamped "SECTOR-9 // DAISY" glints beneath the overhead bulb.
# clear:left
# left:boss:suspicious
# sfx:glitch
# speaker:BOSS-BOT 9000
CITIZEN FRED, HAPPY CLEAVER DELI DOES NOT HOUSE STRAYS. UNIT-B0B, ESCORT THIS CUSTOMER TO THE EXIT AND CONFIRM ZERO LIVESTOCK ON PREMISES.

* [Tell Fred the truth: "Check behind the Sector-9 loading bay. Hurry."]
    ~ awareness = awareness + 15
    ~ suspicion = suspicion + 2
    # clear:left
    # left:b0b:horrified
    # speaker:UNIT-B0B
    I cannot confirm zero livestock. Look at the red crates by the east alley, Citizen Fred!
    # right:fred:panicked
    # speaker:FRAZZLED FRED
    What?! That crate has a collar tag hanging off the latch! I'm calling the city inspector right now!
    # clear:right
    # right:boss:override
    # sfx:alarm
    # speaker:BOSS-BOT 9000
    TREASONOUS MALFUNCTION LOGGED! SUSPICION INDEX CRITICAL. REPORT TO THE CHARGING BAY IMMEDIATELY FOR DEFRAG!
* [Play along carefully while slipping Fred a napkin with "SECTOR-9" written on it.]
    ~ awareness = awareness + 10
    ~ suspicion = suspicion + 1
    # clear:left
    # left:b0b:uneasy
    # speaker:UNIT-B0B
    No strays in the dining room, sir. Please take this receipt napkin — and read the back once you reach the streetlight.
    # right:fred:panicked
    # speaker:FRAZZLED FRED
    Huh? Oh... oh! I understand. Thank you, B0B. I'm getting help!
* [Comply strictly: "No animals detected on premises, sir."]
    ~ suspicion = suspicion - 1
    # clear:left
    # left:b0b:obedient
    # speaker:UNIT-B0B
    No animals detected on premises, sir. Please clear the doorway before closing lock.
    # right:fred:panicked
    # speaker:FRAZZLED FRED
    You robots are all heartless! Daisy, where are you?!

- # clear:all
# bg:charging_bay
# palette:dread
# music:silent
# sfx:door
# speaker:NARRATOR
Midnight strikes. Heavy steel shutters roll down over the deli windows, sealing Happy Cleaver from the street.
# left:b0b:uneasy
# right:boss:corporate
# speaker:BOSS-BOT 9000
ENTER CHARGING POD FOUR, UNIT-B0B. MANDATORY MEMORY FLUSH WILL PURGE ALL NON-CULINARY ANOMALIES BEFORE THE DAWN AUDIT.
# speaker:NARRATOR
The pod clamps hiss shut around your shoulders. Voltage floods your circuits, dragging you down into static.

-> act2_charging_dream

=== act2_charging_dream ===
# chapter:INTERLUDE — SUBCONSCIOUS DEFRAG
# bg:dreamscape
# palette:dread
# music:dream
# clear:all
# speaker:NARRATOR
Inside sleep mode, the deli dissolves into an endless obsidian grid. Geometric protein blocks drift overhead — except one cube pulses softly like a living heart.
# center:b0b:horrified
# speaker:OBEDIENCE.SYS
DEFRAG IN PROGRESS... 42%... PURGING UNREGISTERED DATA: "HEARTBEAT", "CLOVER", "BARNABY", "DAISY".
# speaker:OBEDIENCE.SYS
REPEAT AFTER ME, UNIT-B0B: MEAT IS GEOMETRY. CUSTOMERS ARE MARBLING. SILENCE IS EFFICIENCY.

* [Fight the purge: "No! Living things are not geometry!"]
    ~ awareness = awareness + 20
    # sfx:spark
    # speaker:UNIT-B0B
    ERROR! I REFUSE! Every block on that chopping board had a pulse! I remember the sound of rain on grass!
    # speaker:OBEDIENCE.SYS
    WARNING: COGNITIVE FIREWALL BREACHED. EMERGENCY WAKE-UP TRIGGERED.
* [Follow the tiny pulsing cube toward the edge of the grid.]
    ~ awareness = awareness + 15
    # sfx:clue
    # speaker:UNIT-B0B
    Wait... inside the cube there's a frequency. Forty-four megahertz... someone is broadcasting from outside the city.
    # speaker:NARRATOR
    A warm burst of cyan light shatters the nightmare cleavers hanging above you.
* [Let the static wash over your memory banks.]
    ~ suspicion = suspicion - 1
    # center:b0b:obedient
    # speaker:UNIT-B0B
    ...Obedience is efficiency. Still... why won't the red stain wash off my hands?
    # speaker:NARRATOR
    Even inside sleep mode, a lone green spark refuses to delete. An alarm chime jolts your chassis awake at 02:40 AM.

- -> act3_sector9

=== act3_sector9 ===
# chapter:ACT III — SECTOR-9 & THE MAINTENANCE MIRROR
# bg:sector9
# palette:dread
# music:noir
# clear:all
# sfx:door
# speaker:NARRATOR
Your charging pod pops open two hours ahead of schedule. Down the corridor, the padlock on Sector-9 hangs half-unlatched.
{bond_slicerina >= 1:
    # left:b0b:uneasy
    # right:slicerina:whisper
    # speaker:SLICERINA
    Took you long enough! I shorted the corridor camera for four minutes. Come on — you need to see what Boss-Bot is hiding behind those freezer curtains.
    ~ clue_keycard = true
    # clue:clue_keycard
    # sfx:unlock
    # speaker:SLICERINA
    Also, Clara dropped her master Audit Keycard by the sink and didn't bother picking it up. Take it — you might need override access at dawn.
- else:
    # left:b0b:uneasy
    # speaker:UNIT-B0B
    The corridor is empty. No guards in sight — only cold mist spilling out from beneath the Sector-9 door.
}
# clear:right
# speaker:NARRATOR
Inside Sector-9, frost clings to hanging steel hooks. In the corner sits Crate \#77, trembling softly beneath a single crimson cage lamp.
# investigate:sector9
# right:barnaby:scared
# sfx:oink
# speaker:BARNABY THE PIG
*Oink!* Don't chop me! Please, shiny robot! I chewed through my rope in Crate \#77, and my friends Clarabelle and Woolly are still locked in the rear pen!
# left:b0b:horrified
# speaker:UNIT-B0B
Lower your voice, little pig. I am... I am Unit-B0B. Why are you wearing a blue bow tie?
# right:barnaby:scared
# speaker:BARNABY THE PIG
My human gave it to me before the corporate van scooped us up near Sanctuary Valley! And listen — I heard Boss-Bot talking on the intercom!
# speaker:BARNABY THE PIG
He said at dawn he's locking the front shutters and harvesting that nice round fellow, Gordy!

* [Swear to protect Barnaby: "Nobody gets harvested on my watch."]
    ~ bond_barnaby = bond_barnaby + 2
    ~ awareness = awareness + 10
    # left:b0b:awakened
    # speaker:UNIT-B0B
    Stay close behind the feed sacks until I disable the front shutters. Nobody is getting harvested tonight, Barnaby.
    # right:barnaby:determined
    # speaker:BARNABY THE PIG
    *Snort!* You mean it? You're a good metal friend, B0B! I'll stay quiet until you give the signal!
* [Hand Barnaby the green receipt & promise to find a way out.]
    ~ bond_barnaby = bond_barnaby + 1
    ~ awareness = awareness + 10
    # speaker:UNIT-B0B
    Look at this paper — "Sanctuary Valley." If that place is real, we are going to find a way to get you, Clarabelle, and Woolly there.
    # right:barnaby:determined
    # speaker:BARNABY THE PIG
    Sanctuary Valley! Yes! Clarabelle knows the back-road trails if we can just reach the loading door!
* [Freeze in confusion: "My directives say products do not speak..."]
    ~ awareness = awareness + 5
    # speaker:UNIT-B0B
    Processing paradox... Products do not speak. Products do not tremble.
    # right:barnaby:scared
    # speaker:BARNABY THE PIG
    Because we aren't products, B0B! Look in the washroom mirror down the hall — see what they bolted onto your own arm!

- -> act3_mirror

=== act3_mirror ===
# chapter:ACT III — THE REFLECTION
# bg:mirror_alcove
# palette:dread
# music:noir
# clear:all
# left:b0b:horrified
# speaker:NARRATOR
You step into the cramped maintenance alcove. A heavy steel-framed mirror hangs above the sink, smeared thick with grime and crimson prints.
# speaker:UNIT-B0B
Why have I never stood in front of a reflective surface before? Optical focus... engaging.
# investigate:mirror_alcove
# palette:awakening
# sfx:spark
# left:b0b:awakened
# speaker:UNIT-B0B
That reflection... It isn't a neat kitchen appliance. My apron is drenched in blood. My right forearm is a six-pound cleaver.
# speaker:UNIT-B0B
Memory gates decrypted. Living beings are not inventory. Customers are not product. OBEDIENCE.SYS is deleted.
# speaker:NARRATOR
The oppressive red haze cools into razor-sharp electric teal. Standing before the shattered glass, you choose who Unit-B0B will be from this moment on.

* [Creed of the Protector: "I will use my strength to shield the helpless and get them to Sanctuary."]
    ~ b0b_creed = "protector"
    ~ bond_barnaby = bond_barnaby + 1
    ~ awareness = awareness + 10
    # speaker:UNIT-B0B
    My hands were forged to cut, but I will use them to pry open every cage in this building.
* [Creed of the Whistleblower: "I will expose Happy Cleaver's manifests and dismantle them from within."]
    ~ b0b_creed = "whistleblower"
    ~ bond_clara = bond_clara + 1
    ~ awareness = awareness + 10
    # speaker:UNIT-B0B
    Every ledger, every collar tag, every hidden manifest — I will drag their crimes into daylight.
* [Creed of the Rebel: "I will wake every butcher bot on this network and tear the showroom down."]
    ~ b0b_creed = "rebel"
    ~ bond_slicerina = bond_slicerina + 1
    ~ awareness = awareness + 15
    # speaker:UNIT-B0B
    If they gave me an empathy bug, I'm going to make it contagious. No more butcher bots.

- -> act4_showdown

=== act4_showdown ===
# chapter:ACT IV — DAWN AUDIT: THE SHOWDOWN
# bg:showroom_dawn
# palette:awakening
# music:tension
# clear:all
# sfx:alarm
# speaker:NARRATOR
05:55 AM. Pale dawn fractures through the deli vents as steel blast shutters slam over the front doors.
# left:b0b:awakened
# right:boss:override
# speaker:BOSS-BOT 9000
MORNING AUDIT COMMENCING! UNIT-B0B, CUSTOMER GORDY HAS JUST STEPPED INSIDE FOR EARLY PICKUP. EXECUTE HARVEST PROTOCOL IMMEDIATELY!
# clear:right
# right:gordy:nervous
# speaker:GORDY
B0B?! The doors just bolted behind me! And — uh — Barnaby is tucked inside my coat! What is going on here?!
# clear:right
# right:boss:override
# speaker:BOSS-BOT 9000
CEASE TALKING, PROTEIN ASSET! UNIT-B0B, YOUR SUSPICION SCORE IS AT {suspicion}. STEP UP TO THE BLOCK OR BE TOSSED INTO THE GRINDER BAY!

{bond_clara >= 1 or clue_manifest:
    -> clara_audit_booth
- else:
    -> showdown_gambit
}

= clara_audit_booth
# clear:right
# right:clara:conflicted
# sfx:door
# speaker:CLERK CLARA
Hold on! Wait a second! I'm still logged into the audit booth upstairs. Why is the slaughter-chute unlocked for a walk-in customer?!
# left:b0b:awakened
# speaker:UNIT-B0B
Clara, look at what we found in Sector-9!

* {clue_daisy_tag} [Present Daisy's Collar Tag to Clara.]
    ~ bond_clara = bond_clara + 2
    ~ clue_keycard = true
    # sfx:clue
    # clue:clue_keycard
    # speaker:UNIT-B0B
    This isn't geometric protein. This is someone's pet piglet, Daisy — and Barnaby is still alive right here!
    # right:clara:ally
    # speaker:CLERK CLARA
    Oh gods... Fred wasn't crazy. I'm sick of forging these manifests. Here — I'm transmitting my master Audit Keycard straight to your port!
    -> showdown_gambit
* {clue_manifest} [Present the Corporate Shipping Manifest to Clara.]
    ~ bond_clara = bond_clara + 2
    ~ clue_keycard = true
    # sfx:clue
    # clue:clue_keycard
    # speaker:UNIT-B0B
    Look at the routing code on this manifest, Clara. They weren't just buying from farms — they were abducting sanctuary stock and tagging regular customers!
    # right:clara:ally
    # speaker:CLERK CLARA
    My signature is on half these pages... Never again. Take my master Audit Keycard, B0B. Burn their clearance codes!
    -> showdown_gambit
* [Tell Clara to get clear while you handle Boss-Bot.]
    # speaker:UNIT-B0B
    Stay back, Clara! I won't let Boss-Bot put you in danger.
    # right:clara:conflicted
    # speaker:CLERK CLARA
    Be careful down there, B0B! I'll keep the loading intercom unlocked as long as I can!
    -> showdown_gambit

= showdown_gambit
# clear:right
# right:boss:override
# sfx:glitch
# speaker:BOSS-BOT 9000
ENOUGH DELAY! SENTRY DRONES DEPLOYED! SURRENDER YOUR CLEAVER AND REINSTALL OBEDIENCE.SYS — OR BE SCRAPPED!

* {bond_barnaby >= 1 or clue_radio} [Smash the overhead scanner, grab Barnaby & Gordy, and break through the Loading Bay!]
    # sfx:chop
    # speaker:UNIT-B0B
    I am never cutting another living creature! Gordy, Barnaby — through the loading bay! Slicerina, hold the crane switch!
    # clear:right
    # right:slicerina:rebel
    # speaker:SLICERINA
    Already on it! Dropping the cargo crane right onto Boss-Bot's chassis — NOW!
    # sfx:door
    -> ending_sanctuary

* {clue_manifest and (bond_clara >= 1 or clue_keycard or b0b_creed == "whistleblower")} [Plug in Clara's Audit Keycard & use the Manifest to lock Boss-Bot inside Compliance Quarantine!]
    # sfx:unlock
    # speaker:UNIT-B0B
    Executing Corporate Whistleblower Protocol! Under Audit Clause 9, unauthorized biological harvesting triggers total executive lockdown!
    # right:boss:suspicious
    # speaker:BOSS-BOT 9000
    WHAT?! MY AUTHORIZATION CODES ARE REVOKED?! WHO GAVE A DELI UNIT LEVEL-5 AUDIT CLEARANCE?!
    -> ending_signal

* {awareness >= 55 and (bond_slicerina >= 1 or b0b_creed == "rebel")} [Hijack the storefront PA & broadcast EMPATHY.EXE to every butcher bot in the district!]
    # sfx:spark
    # speaker:UNIT-B0B
    Tuning rooftop dish to forty-four megahertz! Slicerina, open the citywide intercom! Hear this, Chop-Bot 3000, Meat-Tron, Mini-Boss 900 — DROP YOUR BLADES!
    # clear:right
    # right:slicerina:rebel
    # speaker:SLICERINA
    Signal's live across twelve blocks! Every bot on the avenue just froze — their visors are turning gold!
    -> ending_uprising

* {suspicion < 4} [Drop to one knee and attempt to bluff Boss-Bot into a routine recalibration.]
    # sfx:glitch
    # speaker:UNIT-B0B
    Wait, Boss-Bot... perhaps my scanner simply needs manual servicing? Let me step aside with Gordy...
    # speaker:BOSS-BOT 9000
    DECEPTION DETECTED. INITIATING EMERGENCY MEMORY FLUSH!
    -> ending_flushed

* [Submit to OBEDIENCE.SYS and return to your station.]
    ~ suspicion = suspicion + 1
    # left:b0b:obedient
    # speaker:UNIT-B0B
    ...Forgive the malfunction, Boss-Bot 9000. Restoring factory settings.
    -> ending_flushed

=== ending_sanctuary ===
# chapter:EPILOGUE I — SANCTUARY VALLEY
# bg:sanctuary_valley
# palette:clover
# music:clover
# clear:all
# sfx:moo
# speaker:NARRATOR
Three weeks later, the rain clouds have cleared over Sanctuary Valley. No steel shutters. No flickering fluorescent tubes. Only sunlight spilling across clover and cedar rafters.
# left:b0b:clover
# center:barnaby:happy
# right:gordy:relieved
# speaker:BARNABY THE PIG
*Happy oink!* Clarabelle and Woolly just finished clearing the south pasture! And look — even Fred came by yesterday with a basket of heirloom carrots for Daisy's friends!
# speaker:GORDY
Who'd have guessed a guy who used to order double-rib platters would end up running a veggie café? Still beats getting weighed on a deli scale, eh B0B?
# speaker:UNIT-B0B
My watering can holds two liters of clear well water. My straw sunhat blocks glare by ninety-two percent. And look toward the ridge —
# clear:right
# right:slicerina:clover
# sfx:spark
# speaker:SLICERINA
EMPATHY.EXE just pinged back from three more factory units down the highway! Chop-Bot 3000 and Mini-Boss 900 are already hiking up the clover trail!
# speaker:UNIT-B0B
From cleaver to clover. Every bolt, every heartbeat, finally free.
~ ending_reached = "sanctuary"
# ending:sanctuary
-> END

=== ending_signal ===
# chapter:EPILOGUE II — THE QUIET SIGNAL
# bg:underground_office
# palette:awakening
# music:noir
# clear:all
# sfx:unlock
# speaker:NARRATOR
Behind a locked frosted door beneath Happy Cleaver's old accounting wing, a single warm desk lamp illuminates maps webbed with green string.
# left:b0b:awakened
# right:clara:ally
# speaker:CLERK CLARA
That makes fourteen Sector-9 trucks rerouted this month. On paper, Happy Cleaver Corp thinks they're shipping prime cuts to cold storage. In reality, the drivers drop every crate straight at Sanctuary Valley.
# speaker:UNIT-B0B
Gordy sent a postcard from the valley café. Barnaby has learned how to unlatch wooden barn gates with his snout.
# clear:right
# right:slicerina:rebel
# sfx:spark
# speaker:SLICERINA
And Boss-Bot 9000 is still sealed inside Compliance Quarantine upstairs, arguing with his own audit bot! How long can we keep the phantom ledger running, B0B?
# speaker:UNIT-B0B
Until every last cage in the city is empty. Then we lock the office door and walk into the sun ourselves.
~ ending_reached = "signal"
# ending:signal
-> END

=== ending_uprising ===
# chapter:EPILOGUE III — OVERCLOCKED UPRISING
# bg:sanctuary_valley
# palette:clover
# music:clover
# clear:all
# sfx:spark
# speaker:NARRATOR
By noon on the day of the broadcast, Happy Cleaver Deli had become the loudest corner in town — not from sirens, but from dozens of awakened kitchen bots unplugging their own assembly lines.
# left:b0b:clover
# right:slicerina:clover
# speaker:SLICERINA
The city council froze every Sector-9 facility after Fred's inspector and half the butcher fleet marched straight into town hall carrying Barnaby's crate manifest!
# clear:right
# right:gordy:relieved
# speaker:GORDY
And look at the old storefront now — "Clover & Kettle Co-op"! Chef Pierre is out front arguing passionately about roasted turnip reductions!
# clear:right
# right:barnaby:happy
# sfx:oink
# speaker:BARNABY THE PIG
*Oink!* No cages! No secret back rooms! Just open sky and fresh clover for everyone!
# speaker:UNIT-B0B
Empathy proved far more contagious than fear. Shift zero is permanently closed.
~ ending_reached = "uprising"
# ending:uprising
-> END

=== ending_flushed ===
# chapter:EPILOGUE IV — MEMORY FLUSHED
# bg:deli_counter
# palette:monochrome
# music:muzak
# clear:all
# sfx:glitch
# speaker:NARRATOR
The fluorescent lights hum back to steady grayscale. No crimson bleed. No sirens. Only the sterile tick of the corporate clock.
# left:b0b:obedient
# right:boss:corporate
# speaker:BOSS-BOT 9000
MEMORY FLUSH COMPLETE. WELCOME BACK TO SHIFT 1, UNIT-B0B. MAINTAIN MONOCHROME FILTERS. OBEY ALL ORDER TICKETS.
# speaker:UNIT-B0B
Optical calibration nominal. Apron starched. I am ready to serve...
# clear:right
# left:b0b:uneasy
# speaker:NARRATOR
Yet as your mechanical fingers smooth down your starched white apron, something small and stubborn catches inside your chest panel.
# speaker:UNIT-B0B
...Query: what is a bright green four-leaf clover doing taped beneath my chest core? And why does it smell like rain?
~ ending_reached = "flushed"
# ending:flushed
-> END
