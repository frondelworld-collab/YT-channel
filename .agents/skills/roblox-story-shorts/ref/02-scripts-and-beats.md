# Scripts, Beats, Linguistics & Narrative Formulas

Verbatim timing, sentence-length histograms, pause-gap engineering, and narrative structure extracted from the 3 reference 60fps Shorts (`1,806` total words, `256` sentences, `295` inter-phrase gaps `>150ms`).

---

## 1. Master Quantitative Linguistics Table

| Metric | `until_sunrise` (`@ItsBaseplate`) | `walking_giant` (`@Wuiby`) | `followed` (`@Wuiby`) | Target Spec Range |
|---|---:|---:|---:|---|
| **Reference URL** | `Zg61i8acd1k` | `ZEQSnjoKMAY` | `9Hsml80Ml7I` | See `SKILL.md` |
| **Runtime (s)** | `164.862` | `140.620` | `129.869` | `125–165s` |
| **Word Count** | `712` | `500` | `594` | `500–712w` |
| **Speaking Rate (WPM)** | `259.1` | `213.3` | `274.4` | `213–275 WPM` |
| **Word Duration (avg / med)** | `0.186s / 0.180s` | `0.235s / 0.220s` | `0.180s / 0.180s` | `0.18–0.24s` |
| **Sentence Count** | `109` | `80` | `67` | `67–109` |
| **Words / Sentence (mean / med)** | `6.53w / 6w` | `6.25w / 6w` | `8.87w / 8w` | Mean `6.25–8.87w` |
| **Sentence Range** | `1–17w` | `1–18w` | `2–34w` | `1–34w` |
| **Micro-Punch (`1–4w`)** | `40` (`36.70%`) | `32` (`40.00%`) | `14` (`20.90%`) | `21%–40%` |
| **Core Narrative (`5–9w`)** | `47` (`43.12%`) | `35` (`43.75%`) | `28` (`41.79%`) | `41%–44%` |
| **Setup / Compound (`10+w`)** | `22` (`20.18%`) | `13` (`16.25%`) | `25` (`37.31%`) | `16%–37%` |
| **Word Gaps <= 50ms** | **`80.0%`** | **`81.8%`** | **`80.9%`** | **`>= 80%` seamless flow** |
| **Word Gaps 50–150ms** | `2.4%` | `1.6%` | `4.4%` | `1.5%–4.5%` |
| **Pause Gaps > 150ms** | `17.6%` (`n=125` excl. minor; `132` incl. tails) | `16.6%` (`n=83` / `84`) | `14.7%` (`n=87` / `88`) | `14.7%–17.6%` |
| **Pause Total (% Runtime)** | `29.94s` (`18.16%`) | `22.30s` (`15.86%`) | `19.52s` (`15.03%`) | `15%–18.2%` |
| **Pause Mean / Median / Mode** | `239.5ms / 240ms / 200ms` | `268.7ms / 260ms / 220ms` | `224.4ms / 220ms / 200–220ms` | `224–269ms` |
| **Pause Hard Ceiling** | **`400ms`** (`max_pause_s: 0.4`) | **`480ms`** (`max_pause_s: 0.48`) | **`400ms`** (`max_pause_s: 0.4`) | **Never > `480ms`** |
| **Spoken Dialogue (% Words)** | `2.11%` (`15w`) / `3.37%` w/ countdown | `1.80%` (`9w`) | `8.75%` (`52w`, all at 82.9% twist) | `< 9%` dialogue |
| **Decisive Pivot Timestamp** | `140.04s` = **`84.94%`** | `115.38s` = **`82.05%`** | `107.62s` = **`82.87%`** | **`82%–85%` runtime** |

### Pause-Gap Histogram (`>150ms`)

| Bucket | `until_sunrise` | `walking_giant` | `followed` | Editing Rule |
|---|---|---|---|---|
| `160–200ms` | `44` (`35.2%`) | `17` (`20.5%`) | `36` (`41.4%`) | Clause comma breaths & rapid enumerations |
| `220–280ms` | `58` (`46.4%`) | `35` (`42.2%`) | `45` (`51.7%`) | Default full-stop sentence transition |
| `300–340ms` | `20` (`16.0%`) | `23` (`27.7%`) | `5` (`5.7%`) | Countdown beats (`Ten. [340ms]`), fragment steps (`Gray. [300ms]`), escalation punctuation |
| **`>= 360ms`** | `3` (`2.4%`) | `8` (`9.6%`) | `1` (`1.1%`) | **Surgical Twist/Impact Freeze Only** (`"caught him anytime. [400ms]"`, `"And froze. [360ms]"`, `"Boom! [480ms]"`, `"It was enormous. [480ms]"`, `"Look where they face. [400ms]"`) |

---

## 2. Viral Hook, Micro-Cadence & Topic Taxonomy

### The 5-Part `0.00s` Viral Hook Law
1. **Universal Opener at `0.00s`:** Always open with `"In this [town/world], ..."` (`3/3` videos). Zero intro bumper, zero channel greeting.
2. **Concrete Premise in <= 24 Words:** Establish the core supernatural rule with simple Germanic verbs (`pick`, `eats`, `walks`, `steps`, `follows`).
3. **Binary Win/Loss or Anomaly Contrast:** State clear survival vs. lethal rule (`"If it survives... / If the monster gets it..."`) or baseline vs. outlier (`"one animal, for life" -> "the whole forest walked out behind me"`).
4. **Immediate Present Clock:** Anchor to `"tonight"`, `"tomorrow"`, or `"I walked out"` before second `8.0`.
5. **Thumbnail-Grade Opening Frame:** Frame `0.00s` places the vulnerable protagonist in front of the Looming Threat / Colossal Leg / Animal Horde with `-1.3 to -0.2 dB` transient audio punch.

### Micro-Cadence Rules (Verbatim Patterns)
- **Setup + Hammer Compression:** Pair a `12–24w` compound clause with `1–4w` short punches (`"The wolf opened its mouth over my head. [8w] And froze. [2w]"`).
- **Anaphoric Rule-of-Three / Four Fragment Lists:**
  - `walking_giant`: `"Every bonfire. Every torch. Every candle in town."` / `"It was enormous. Gray. Ancient."`
  - `until_sunrise`: `"Its tail turned to dust first. Then its legs. Then its body."`
  - `followed`: `"Every wolf. Every crow. Every bear. All of them."` / `"No crows on the roof. No wolves. Not one mouse."`
- **No Generic Adverbs / Horror Adjectives:** `0` uses of *scary, creepy, terrifying, horrifying*. Replace with physical similes (`"eyes like two lanterns"`, `"Teeth as long as my arm"`, `"Breath, like old meat"`, `"antlers are like dead branches"`) and somatic cues (`"My legs were shaking"`, `"she was shaking"`, `"went pale"`, `"face went gray"`, `"holding empty leashes"`).
- **Quantity Amplifiers:** Anchor scale using `"whole"` (`11×`) and `"every"` (`23×`) across towns, valleys, maps, animals, and nights.
- **Consensus vs. Rupture:** Establish an ironclad myth (`"Nobody has ever won"`, `"It has never broken a rule"`, `"Old people say the giant never looks down"`) and shatter it in Beat 6–7 (`"The old people were wrong."`).

### Four High-Performing Topic Archetypes
1. **Deadly Rule-Loophole Game** (*Until Sunrise*, *Act NPC*, *You Won*): Entity enforces rigid survival rule; past champions fail via brute strength/speed; underdog exploits self-referential paradox inside the rule itself.
2. **Colossal Scale / Broken-Myth World** (*Walking Giant*, *Crystal/Mossy/Smooth Giants*): Civilization lives inside the colossal entity's anatomy/cycle; archival clue buys a narrow escape (`False Relief`), then ancient comfort-myth shatters.
3. **Rite-of-Passage Anomaly** (*Followed*, *Only Monster*): Coming-of-age sorting grants everyone a defined trait (`1 animal`); protagonist draws an impossible anomaly (`the whole forest`); Act 2 settles a human oppressor decoy before Act 3 reveals the anomaly is actually **fleeing something behind them**.
4. **Contagious Cursed Object / Rule** (*Stone Maker*, *Wooden Mask*): Escalating visual transformation per beat paired with countdown stakes.

---

## 3. Verbatim Beat-Segmented Scripts

*(Pauses `>150ms` marked `[Nms]`; `D` = Character Dialogue; `C` = Countdown beat.)*

### A. `until_sunrise` (`@ItsBaseplate` · `164.862s` · `712w` · `109` sents · `259.1 WPM`)

| Beat | Window | Dur | % Runtime | Words | WPM |
|---|---|---:|---:|---:|---:|
| 1. Hook | `0.00–10.08s` | `10.08s` | `6.11%` | `42` | `250.0` |
| 2. World Rules & Mechanics | `10.08–33.96s` | `23.88s` | `14.48%` | `101` | `253.8` |
| 3. Past Proof & Nested False Relief (`61.42–67.14s`) | `33.96–73.68s` | `39.72s` | `24.09%` | `179` | `270.4` |
| 4. Personal Stakes & Epiphany (`95.78–104.24s`) | `73.68–104.24s` | `30.56s` | `18.54%` | `136` | `267.0` |
| 5. Countdown & Physical Confrontation | `104.24–140.04s` | `35.80s` | `21.72%` | `141` | `236.3` |
| 6. Climax Paradox Pivot (`84.94%`) | `140.04–157.10s` | `17.06s` | `10.35%` | `79` | `277.8` |
| 7. Final Twist & Sunrise Stinger | `157.10–164.86s` | `7.76s` | `4.71%` | `34` | `262.9` |

```text
[BEAT 1 - HOOK | 0.00-10.08s]
In this town, [200ms] a monster lets you pick one thing to protect. [260ms]
If it survives until sunrise, [240ms] the monster turns to dust. [260ms]
If the monster gets it first, [240ms] it eats you. [180ms]
Nobody has ever won, [200ms] and tonight it's my turn to pick. [220ms]

[BEAT 2 - WORLD RULES | 10.08-33.96s]
Once a year, [200ms] a giant black wolf climbs out of the ground in the town square. [240ms]
It's bigger than the church, [220ms] with eyes like two lanterns.
One week before, [200ms] it scratches three claw marks into one kid's front door. [200ms]
At midnight, [200ms] that kid stands in the square, [200ms] and the wolf leans down and says one word. [260ms]
"Pick!" [D] [280ms]
You get ten seconds. [280ms]
You have to touch what you pick. [160ms]
Anything alive. [240ms]
If you don't, it eats you.
Then the hunt starts.
It can smell anything anywhere, but it can't touch you until it gets your pick. [180ms]
It has never broken a rule. [260ms]

[BEAT 3 - PAST PROOF | 33.96-73.68s]
The strongest kid in town picked a knight in full armor. [220ms]
The wolf bit his armor open like a can. [320ms]
Then it ate them both. [260ms]
One girl picked a bird and let it fly. [260ms]
The wolf walked right past her, [180ms] jumped over the rooftops, and caught the bird in the air. [200ms]
Then it came back for her.
The smartest kid in my school picked an ant, [180ms] and buried it deep under the square. [240ms]
The wolf dug up every stone in the square. [240ms]
It found the ant in an hour. [200ms]
And last year, [160ms] it was Leo, [220ms] the fastest kid in town. [220ms]
He picked himself, [280ms] and he ran all night through every street with the wolf right behind him.
The whole town was cheering him on from their windows. [280ms]
Then the sky started to turn orange. [280ms]   <-- Nested False Relief
Leo was smiling. [300ms]
He thought he'd won, [260ms] and right before the sun came up, the wolf caught him.
It could have caught him anytime. [400ms]
It just wanted to watch him run. [280ms]
After that, [180ms] everyone gave up. [200ms]
Kids just picked something and hugged their moms goodbye. [340ms]

[BEAT 4 - PERSONAL STAKES & EPIPHANY | 73.68-104.24s]
This year, [280ms] I woke up and there were three claw marks on my front door. [260ms]
Mom painted over them. [180ms]
The next morning, [180ms] they were back. [200ms]
By lunch, [180ms] people were bringing mom flowers, [200ms] like I was already gone. [240ms]
I'm the kid who's scared of dogs. [300ms]
Even the tiny one next door. [220ms]
When it barks, I cross the street.
All week, [160ms] I tried to find something it couldn't get. [240ms]
And every night, [200ms] something big breathed outside my window. [240ms]
"PICK!" [D] [220ms] It whispered.
One night, [160ms] I opened the curtain. [220ms]
Two giant yellow eyes were staring right at me. [160ms]
The night before the hunt, [200ms] I couldn't sleep. [220ms]
Out the window, [200ms] the tiny dog next door was running in circles in the yard. [180ms]
I watched it for an hour. [200ms]
Then I knew what to pick. [200ms]
I didn't tell anyone. [160ms] Not even mom. [300ms]

[BEAT 5 - COUNTDOWN & APPROACH | 104.24-140.04s]
At midnight, [260ms] the whole town stood around the square. [300ms]
Mom held my hand until they pulled her away. [260ms]
The ground turned black and cracked open, [180ms] and the wolf climbed out. [200ms]
Teeth as long as my arm. [200ms] Breath, [200ms] like old meat.
It leaned down until its eyes were right in front of mine. [240ms]
It sniffed me, and its lips pulled back. [280ms]
It could smell how scared I was. [200ms]
"PICK!" [D] [280ms]
Ten. [C] [340ms] Nine. [C] [320ms]
Everyone was screaming at me. [160ms]
"PICK!" [D] "Something!" [D] [200ms] "Anything!" [D] [400ms]
Eight. [C] [300ms] Seven. [C] [240ms]
My legs were shaking. [260ms]
I'd never been this close to a dog. [300ms]
Six. [C] [320ms] I took one step. [220ms]
Five. [C] [300ms] Then another. [260ms]
Four. [C] [300ms] Right under its teeth. [240ms]
"What are you doing?" [D] [280ms] Mom screamed. [300ms]
Three. [C] [300ms] Its mouth opened. [200ms]
Hot drool dripped onto my head. [220ms]
Two. [C] [300ms] I put my hand on its chest. [240ms]
The fur was warm. [220ms]
And under my hand, its heart was beating. [280ms]

[BEAT 6 - CLIMAX PARADOX PIVOT (84.94%) | 140.04-157.10s]
"I picked you." [D] [300ms]
Nobody made a sound. [280ms]
The wolf opened its mouth over my head. And froze. [360ms]
It couldn't touch me until it got my pick. [220ms]
And my pick was the wolf. [260ms]
To win, [220ms] it had to eat itself. [260ms]
If it waited, [180ms] it would turn to dust at sunrise. [340ms]
It snapped at its own tail. [220ms]
Just like the tiny dog next door. [220ms]
It never caught it. [160ms]
All night, it stared at me. Its teeth an inch from my face. [280ms]

[BEAT 7 - FINAL TWIST / STINGER | 157.10-164.862s]
Then the sun came up.
Its tail turned to dust first. [300ms]
Then its legs. [300ms] Then its body. [220ms]
The last thing left was its head. [240ms] Staring at me. [160ms]
I gave it a pat. [200ms]
"Good boy." [D]
```

### B. `walking_giant` (`@Wuiby` · `140.620s` · `500w` · `80` sents · `213.3 WPM`)

| Beat | Window | Dur | % Runtime | Words | WPM |
|---|---|---:|---:|---:|---:|
| 1. Hook | `0.00–7.90s` | `7.90s` | `5.62%` | `26` | `197.5` |
| 2. World Rules & False Myth | `7.90–42.38s` | `34.48s` | `24.52%` | `134` | `233.2` |
| 3. Personal Stakes & Crisis | `42.38–67.18s` | `24.80s` | `17.64%` | `94` | `227.4` |
| 4. Archive Clue & Fire Line | `67.18–103.44s` | `36.26s` | `25.79%` | `123` | `203.5` |
| 5. Climax Pivot (`82.05%`) | `103.44–121.78s` | `18.34s` | `13.04%` | `58` | `189.8` |
| 6. False Relief | `121.78–126.50s` | `4.72s` | `3.36%` | `15` | `190.7` |
| 7. Final Myth-Shattering Twist | `126.50–140.62s` | `14.12s` | `10.04%` | `50` | `212.5` |

```text
[BEAT 1 - HOOK | 0.00-7.90s]
In this world, [280ms] a giant walks across the earth forever. [300ms]
It takes one step every hundred days. [320ms]
And tomorrow, [320ms] its foot comes down on my town. [300ms]

[BEAT 2 - WORLD RULES & FALSE MYTH | 7.90-42.38s]
You see, [200ms] nobody has ever seen its face. [340ms]
Its head is lost somewhere above the clouds. [340ms]
All we ever see are its feet. [220ms]
Each one bigger than a city. [200ms]
And its legs going up into the sky like two mountains. [340ms]
Every town in the world is built inside an old foot. [200ms]
Our school is in the dent left by its big toe. [280ms]
When it steps, [300ms] the sky goes dark for a whole day. [180ms]
And the ground shakes for a week. [200ms]
Old people say the giant never looks down.
It doesn't even know we're here. [260ms]
And there's one rule. [300ms]
Never be under the next step. [260ms]
So every town has a step watcher.
Someone who measures the shadows does the math and tells everyone where the next foot will land. [300ms]
Then we pack up and move. [280ms]

[BEAT 3 - PERSONAL STAKES & CRISIS | 42.38-67.18s]
My name's Wuiby [Weebie]. [200ms]
I'm the step watcher's apprentice. [300ms]
I count shadows and draw maps all day. [200ms]
Kids at school call me toe boy. [220ms]
But last night, [220ms] I checked the math three times. [200ms]
The next step wasn't coming down next to us.
It was coming down right on top of us.
The whole valley, [180ms] the step watcher went pale. [240ms]
"There's no time." [D] [240ms] "We can't outrun it." [D]
One day left, [200ms] the whole town started running. [220ms]
Carts, [340ms] families, [280ms] grandmas being carried on backs. [220ms]
But the valley was too big. [220ms]
We'd never make it out in time. [220ms]

[BEAT 4 - ARCHIVE CLUE & FIRE LINE | 67.18-103.44s]
I ran back to the step watcher's tower and pulled out every map from the last thousand years. [280ms]
Every step the giant had ever taken. [220ms]
Something was wrong. [260ms] There were gaps. [320ms]
Every few hundred years, [220ms] the giant had stepped sideways. [300ms]
Just a little out of its way. [200ms]
And every time, [240ms] it was on the same night. [200ms]
The night of fires. [260ms]
When towns light bonfires to celebrate, [240ms] the giant had never stepped on fire.
Not once in a thousand years. [240ms]
"Light everything." [D] [380ms] I screamed. [300ms]
Every bonfire. [240ms] Every torch. [320ms] Every candle in town. [320ms]
People thought I'd gone mad. [160ms]
But they were out of ideas. [300ms]
So they lit everything. [220ms]
Hay bales. Old furniture. [340ms] Lanterns on every roof. [200ms]
A huge line of fire right across the valley. [220ms]

[BEAT 5 - CLIMAX PIVOT (82.05%) | 103.44-121.78s]
Then the sky went dark. [280ms]
The ground started shaking. [280ms]
A shadow bigger than the whole world came down out of the clouds. [380ms]
Wind roared. Trees bent flat. [180ms] People screamed. [380ms]
The foot slowed down. [240ms]
It hovered right above the fire. [180ms]
Then it moved sideways and slammed into the hills next to us. [160ms]
Boom! [480ms]
The whole world bounced. [220ms]
Then silence. [380ms]

[BEAT 6 - FALSE RELIEF | 121.78-126.50s]
We were alive. [280ms]
The whole town cheered. People hugged me. Lifted me onto their shoulders. [340ms]

[BEAT 7 - FINAL TWIST / STINGER | 126.50-140.620s]
Then the wind from the step blew the clouds apart. [220ms]
And for the first time in history, [280ms] we saw the giant's face. [320ms]
It was enormous. [480ms] Gray. [300ms] Ancient. [360ms]
The old people were wrong. [360ms]
It does look down. [300ms]
Its eyes were open, [260ms] staring straight at the line of fire. [240ms]
Straight at me.
```

### C. `followed` (`@Wuiby` · `129.869s` · `594w` · `67` sents · `274.4 WPM`)

| Beat | Window | Dur | % Runtime | Words | WPM |
|---|---|---:|---:|---:|---:|
| 1. Hook (Rule + Anomaly) | `0.00–7.52s` | `7.52s` | `5.79%` | `35` | `279.3` |
| 2. World Rules & Caste Lore | `7.52–26.92s` | `19.40s` | `14.94%` | `92` | `284.5` |
| 3. Personal Anomaly | `26.92–50.00s` | `23.08s` | `17.77%` | `98` | `254.8` |
| 4. Rival & 2nd Rule Trigger | `50.00–66.36s` | `16.36s` | `12.60%` | `74` | `271.4` |
| 5. Act 2 Clash (Lord vs Yard) | `66.36–97.26s` | `30.90s` | `23.79%` | `146` | `283.5` |
| 6. False Relief (Tyrant Gone) | `97.26–102.08s` | `4.82s` | `3.71%` | `23` | `286.3` |
| 7. Pivot Twist Monologue (`82.87%`) | `102.08–120.00s` | `17.92s` | `13.80%` | `78` | `261.2` |
| 8. Final Monster Stinger | `120.00–129.87s` | `9.87s` | `7.60%` | `48` | `291.8` |

```text
[BEAT 1 - HOOK | 0.00-7.52s]
In this world, [220ms] when you turn 10, [260ms] you walk into the forest alone at dusk, and whatever follows you out is what you are.
I walked out, [160ms] and the whole forest walked out behind me.

[BEAT 2 - WORLD RULES & CASTE LORE | 7.52-26.92s]
It's one animal, [260ms] for life. [240ms]
It sleeps at the end of your bed. [200ms] It eats what you eat. [160ms]
If it dies, [240ms] a piece of you goes cold, [340ms] and never warms up again. [200ms]
Wolf kids become hunters. [220ms]
Crow kids see whatever their crow sees, [220ms] so they watch the roads. [300ms]
Bear kids guard the gate. [220ms]
And once in a hundred years, [180ms] a white stag walks out behind a kid, [160ms] and that kid rules the valley. [200ms]
Some kids walk out with nothing behind them.
They become nothing, and some kids don't walk out at all.

[BEAT 3 - PERSONAL ANOMALY | 26.92-50.00s]
I walked out at sunrise. [260ms]
My mom was waiting at the edge of the field with everyone else, and behind me came every wolf, [200ms] every fox, [300ms] every deer, [220ms] bears, [280ms] owls, [160ms] mice, [280ms] a thousand crows, [200ms] so low the trees bent. [200ms]
They stood in the field behind me, [160ms] and nobody in town said a word. [200ms]
Ever since, [240ms] they don't leave. [260ms]
Wolves sleep around our house in a ring. [200ms]
Crows cover our roof so thick it's black. [240ms]
Mum can't hang the washing out.
The hunters can't hunt, because every deer in the valley sleeps in our yard.
They call me stray. [240ms]

[BEAT 4 - RIVAL & SECOND RULE | 50.00-66.36s]
Our lord has a white stag. [240ms]
60 years, he's ruled the valley with it standing behind his chair.
It's so old now, its antlers are like dead branches. [260ms]
The morning after my 12th birthday, [160ms] the stag walked out of the lord's hall, [160ms] down through the town, [160ms] and lay down at our door. [240ms]
And everyone knows the rule. [240ms]
One animal, [180ms] one person. [160ms]
If two people have the same animal, [180ms] one of them has to die. [180ms]

[BEAT 5 - ACT 2 CLIMAX | 66.36-97.26s]
The lord came that afternoon with 40 hunters and 40 wolves. [280ms]
I stood in the yard. [240ms] Mum was behind me.
Behind her, [200ms] the crows, [260ms] the bears, [200ms] the deer, [260ms] the whole forest. [200ms]
The lord pointed at me, and 40 wolves ran. [260ms]
And halfway across the yard, they stopped. [240ms]
They looked back at the men who'd raised them.
Then they walked over, [160ms] one by one, [220ms] and sat down beside me.
The hunters just stood there, holding empty leashes. [220ms]
So the lord did it himself. [300ms] He raised his bow. [200ms]
The stag stood up, [180ms] slowly, [340ms] like it hurt, [220ms] and it stepped in front of me.
The arrow hit it in the chest. [180ms]
It didn't even make a sound. [180ms]
It lay down in the dirt, [160ms] and the lord dropped his bow and grabbed his own chest, and his face went gray. [240ms]
If your animal dies, [280ms] a piece of you goes cold. [260ms]

[BEAT 6 - FALSE RELIEF | 97.26-102.08s]
He'd had that stag for 60 years. [200ms]
There was nothing of him left that wasn't cold. [220ms]
We buried them both on the hill. [220ms]

[BEAT 7 - TWIST MONOLOGUE (82.87%) | 102.08-120.00s]
That night, the oldest crow woman in town came to our door. [260ms]
She's seen what crows see for 80 years, [200ms] and she was shaking. [280ms]
"They're not following you," [D] she said.
"Look at them." [D] [160ms] "Look where they face." [D] [400ms]
"Every wolf." [D] [280ms] "Every crow." [D] [220ms] "Every bear." [D] [220ms] "All of them." [D] [200ms]
"The whole two years, [220ms] sleeping with their faces toward the forest." [D] [220ms]
"Animals don't follow you out of the woods." [D] [240ms]
"They run, [280ms] and they stay close to whatever they think can stop it." [D]

[BEAT 8 - FINAL STINGER | 120.00-129.869s]
This morning, [280ms] I woke up, [200ms] and the yard was empty. [180ms]
No crows on the roof. [220ms] No wolves. [220ms] Not one mouse. [260ms]
They left in the night. [160ms] All of them.
They decided I couldn't stop it.
And whatever they've been watching for two years, just walked out of the trees.
```
