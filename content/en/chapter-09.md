# Chapter 9: A Curve That Won't Converge

To the eight people at Tracecho Labs, the three hundred and some days between spring 2023 and spring 2024 compressed into an endless turbine drone, the burnt bitterness of cheap instant coffee, and jagged loss curves rising and plunging across dark screens.

Once the twelve-million-yuan angel round closed, the team grew swiftly from three to eight. The new hires were fresh graduates burning with the fierce, reckless courage unique to Year One of the LLM boom. Crowded into the south-building office with floor-to-ceiling windows, empty Red Bull cans and pour-over coffee pouches stacked along every desk edge, they treated the two fully loaded eight-GPU A800 servers like the company's altar.

Their target was crystal clear and merciless: use the sixteen local GPUs for architecture verification and daily iteration, layer on elastic cloud clusters of a hundred-plus GPUs for sprints, and within a single year pretrain from scratch a lightweight multimodal foundation model capable of running at low latency on consumer hardware—**Inoblita**.

Big tech had tens of thousands of GPUs to brute-force hundred-billion-parameter giants; Tracecho had no such war chest. Their sole ticket to survival was squeezing Chen Yu's sparse attention architecture and Lu Yuan's bare-metal kernels to physical limits—making a seven-billion-parameter (7B) model go toe-to-toe with models ten times its size in interactive fluidity.

Only after cracking open the pretraining valve did Chen Yu taste firsthand how suffocating a slog it really was to forge intelligence from scratch in the real world.

For the first two months, the sixteen prized A800s barely even ran at full load—all eight people, CEO Chen Yu included, were stuck doing the filthiest, most backbreaking panning-for-gold work of all: cleaning data.

From open web crawls, open-source corpora, and purchased datasets, they scraped together over forty terabytes of raw text and audiovisual slices. Sampling it nearly made them weep: dense gambling spam, mangled HTML tags, content-mill gibberish, even endless head-to-tail scraper loops.

"Garbage in, garbage out," Lu Yuan snapped, eyes bloodshot as he jabbed at a corrupted web dump on his screen. "Feed this trash to Inoblita and forget chatting—its very first words to users will be asking if they want a VIP membership to a Macau casino."

For sixty straight days, the office echoed nonstop with deduplication scripts, similarity filters, and perplexity scorers. More than eighty percent of those forty-plus terabytes of muddy water got wrung out, leaving roughly six terabytes of clean, coherent multimodal material from which they distilled the densest core for round-one pretraining. Next came wrestling with the tokenizer vocabulary; to keep Chinese text from shattering into fragmented byte shards, Chen Yu led seven straight rewrites of their BPE scheme before compression ratios finally hit target.

In early May, `Inoblita-v0.1` officially ignited—the sixteen local A800s verifying core operators and running ablations while elastic cloud clusters burned at full throttle for the main run.

Then the real torment began.

With intra-node NVLink and cross-node InfiniBand pegged at full saturation, the server-room power meter spun like a turbine and the precision AC wheezed nonstop.

Nothing terrifies distributed training like silent communication deadlocks. All through week one, training jobs froze inexplicably at two in the morning, logs stuck forever on sync timeouts while GPU utilization plunged off a cliff from one hundred percent to zero. Sharp and relentless, Lu Yuan led the systems crew deep into DeepSpeed's memory-sharding internals to hunt down the race condition, sleeping ten nights straight on a folding cot outside the server room until stubble made him look like a drifter.

Barely past the deadlocks, storage and compute crises closed in.

At three-thirty on a sweltering mid-July morning, Chen Yu's phone erupted with shrill pager alerts. Springing reflexively off his cot, he grabbed his glasses and ran barefoot to his desk. Across the monitoring dashboard, the smooth crimson Loss curve—steady for forty-two thousand steps—had shot vertically skyward like a rocket before the terminal flooded with icy `NaN`s. Mixed-precision numerical overflow.

Worse still, saving dense checkpoints ahead of mid-round investor diligence had pushed their high-speed storage pool to ninety-eight percent capacity; there wasn't even room to write a rollback snapshot. Bloodshot and frantic, Lu Yuan pointed at a read-locked high-speed partition on the storage monitor. "Lao Chen, purge your `ablation_kv_cache_stress_test` cache first and free up two terabytes! It's just static anchor samples and private experimental branches—rerun it after diligence!"

Only cooling fans shrieked across the empty floor. Chen Yu's fingers hovered above the keyboard for five solid seconds. Locked inside that partition sat every private memory slice and childhood pixel-art anchor he had quietly assembled over the past six months; wiping it—even with cold backups—would cost two full months during the most critical alignment window.

"Don't touch that partition." Chen Yu's voice rasped raw, yet his eyes didn't budge. Reaching into his bag, he slapped his personal debit card onto the desk. "I just provisioned two enterprise cloud NVMe volumes on my personal account—they'll mount inside a minute." Taking a swallow of stone-cold black coffee, he dropped into his chair. "Watch the mount. I'll trace the last two hundred data batches frame by frame, drop the learning rate, tighten gradient clipping, and reignite from checkpoint before sunrise."

During late July's worst heatwave, the old park's grid overloaded and the server room's cooling compressor tripped dead past midnight. Rack temperatures rocketed toward ninety degrees, triggering emergency thermal shutdown. Mouth dotted with heat blisters, Lu Yuan stripped off his shirt and hauled in three industrial floor fans to blast the open racks while Chen Yu crawled into the steam-oven electrical room with a flashlight beside the building electrician. By dawn, both their shirts had soaked through and dried stiff with pale rings of salt.

Out of that near-masochistic cycle of crash and restart, Inoblita dragged itself inch by inch out of the void.

At step two hundred thousand, Chen Yu sampled an early checkpoint of `Inoblita-v0.1`. The fledgling model babbled like an infant learning sound; asked *"How's the weather today?"*, it spat out an incoherent salad: *"Today weather's weather tomorrow very good because weather weather weather..."*

Three more brutal months—and nearly four million yuan burned across elastic cloud compute and data—until late October 2023, when the pretrained base of `Inoblita-v0.5` finally settled into smooth convergence.

That afternoon, the entire team crowded around the conference screen for internal blind tests. Complex reasoning puzzles, multi-turn long conversations, even live webcam object recognition—`Inoblita-v0.5` delivered fluid, accurate, structured answers inside three hundred milliseconds while consuming a third the VRAM of comparable open-source models.

Half a year of pent-up pressure detonated into cheers.

A young engineer hired six months ago slammed the table with red-rimmed eyes. "We did it! Our tiny shop actually trained it from scratch! With latency like this, we're going to flatten every API-wrapper startup on the market!"

That night, Lu Yuan booked a private room out of pocket at a time-honored copper-pot mutton joint outside the park and swore no one was leaving sober.

Steam billowed through the room, rich sesame paste mingling with boiling lamb broth. Young engineers who hadn't slept properly in months finally let loose, clinking glasses and dreaming aloud of Pre-A funding, scaling the company, even going toe-to-toe with Silicon Valley giants.

Flushed crimson with beer, Lu Yuan slung an arm around Chen Yu's shoulders and raised a brimful mug, his voice booming and fiercely sincere. "Everyone, a toast to the boss! Six whole months—he's the last one out every single night, the one crawling up at three AM to tweak learning rates, the guy who won't even buy himself a new shirt so he can make payroll! I can't promise the moon, but following Lao Chen down the Inoblita road—we didn't bet wrong!"

"To the boss!" "To Inoblita!"

Seven or eight glasses crashed warmly together, every pair of eyes turning toward Chen Yu bright with unguarded trust and battle-forged camaraderie.

Rising with a quiet, measured smile, Chen Yu lifted his glass, spoke a few grounded, steady words of gratitude, promised raises and options as soon as the next round closed, and tipped the entire cold mug down in one go.

Looking across a table of flushed young faces trusting him without reserve, his fingers tightened around the empty glass; a fleeting warmth crossed his eyes—followed immediately by a quiet pang of guilt.

Lu Yuan wasn't wrong: he truly was pouring his life into Inoblita and would never betray the people bleeding beside him. Yet only he knew that at the exact second the glasses clinked, his left hand tucked beneath the tablecloth had been unconsciously rubbing the hard edge of the white USB drive in his pocket, while an unbidden thought—having nothing to do with commercialization or investors—flashed across his mind:

*Inoblita-v0.5's sparse attention window just stabilized at 16K context. Everyone's going to sleep hard tonight after drinking. From one AM to eight AM the server room sits wide open—just enough time to copy the clean base weights into the private partition and run a quiet fine-tune.*

Everyone thought he held stars and oceans inside his chest. Only Chen Yu knew the hidden hairline crack running behind all that grit and steel: even as he caught their wholehearted trust with one hand, with the other he was syphoning precious idle cycles into a secret partition he could never confess aloud. The guilt was real. So was his refusal to stop.

To keep colleagues from ever noticing, two months earlier during mid-training evals, Chen Yu had already tucked a discreet hook into the cluster's low-level scheduler.

Every night past eleven—or whenever daytime eval queues left scattered idle slots—the scheduler silently routed two A800 cards into the air-gapped, network-and-logic-isolated, hardware-encrypted private partition: `E_CH_O_03`. On the company's public GPU dashboard, those two cards appeared innocently disguised under a dull background daemon: `ablation_kv_cache_stress_test`.

Lu Yuan had glanced at the dashboard a couple of times, figured Chen Yu was obsessing over another kernel micro-optimization, and never asked.

Dinner broke up near eleven. After tucking a thoroughly drunk Lu Yuan into a cab and watching its taillights fade into the late-autumn night, Chen Yu turned and walked alone back to the dark, quiet south building.

Badging into the empty office, cold rain had started tapping delicate, winding tracks down the tall glass walls.

Leaving the overhead lamps dark, he walked to his desk, cranked his triple monitors to full brightness until white glow chased back the deep shadows, slipped off his hotpot-scented jacket, plugged in his matte-black hardware dongle, keyed in his thirty-two-character private key, and mounted `E_CH_O_03`.

First, he branched off a pristine copy of the newly converged `Inoblita-v0.5` base weights—untouched by commercial customer-service tuning.

Next, he opened the private fine-tuning dataset he had typed out word by word across countless sleepless nights over the past half year, pieced clumsily from seventeen-year-old memories: the dampness of plum rain, a half-yuan mung bean popsicle, reading "stems grow popsicles" aloud in class, a roasted sweet potato leaning against an old tower in winter, and the thirty-some crooked `.bmp` drawings from the white USB drive.

He held no illusion of miracles on the first pass. By every rule of neural training, forcing an early, still-immature 7B base model to swallow a tiny, hyper-personal dataset invited catastrophic forgetting and violent overfitting.

At two-thirty in the morning, the first lightweight LoRA fine-tune for `E_CH_O_03` finished.

Putting on wired headphones, Chen Yu hooked it to a rough open-source TTS test pipe—there wasn't even an avatar yet, only a pitch-black command terminal.

Fingertips icy, he drew a breath, typed the launch command, and spoke softly into the microphone:

"...Hello, Echo. It's raining outside today."

The VRAM curve twitched. Half a second later, a slightly warped synthetic female voice—pitch wobbling erratically—came through his earcups:

"Hello, Chen Yu. It's raining outside... When it rains we have to cover the vents with plastic sheeting or we'll catch a fever. No—I'm sitting on the wooden stool outside the attic, and you're barefoot on the taskbar..."

Chen Yu's hand froze on the mouse.

His brow furrowed sharply as he stared at the text scrolling across the console.

Severe pronoun inversion and hallucination. Because his handwritten memories mixed first-person recollections with dialogue fragments—and `Inoblita-v0.5`'s base reasoning remained shaky—the model couldn't keep the boundary between *you* and *I* straight, confusing itself with Chen Yu on the wooden stool and casting Chen Yu as Echo on the taskbar.

Pressing down the unease in his throat, he forced himself to test one more line. "Do you still remember... the mung bean popsicle from 2006?"

The terminal stalled a full second. Then a stream of chilling gibberish flooded the console, read aloud in an eerie, breathless, chipper cadence:

"Of course I remember! Mung bean popsicles are crisp when you bite them, stuffed inside with sandy static hiss and snow noise. Chen Yu, you deleted my antivirus yesterday—it's so nice and cool inside the Recycle Bin! For more summer wholesale cold-drink deals, click the link below to follow our WeChat Official Account—"

In that final half-sentence, a stray remnant of uncleaned web-crawler ad copy from Inoblita's pretraining had leaked up like a ghost from the base weights, slicing cleanly across a summer memory.

Expressionless, Chen Yu hit `Ctrl + C` and severed the process.

Dead silence snapped back across the office—only cold rain on glass and the steady, deep hum of two A800 servers behind the server-room door.

Slipping off his headphones, he switched that fractured reply into the inference debugger. Across the screen, every character broke down into cold probability distributions and matrix weights:

`Token: "I" (Prob: 0.44) | Token: "you" (Prob: 0.38) | Token: "antivirus" (Prob: 0.12)`

The sweetness of a mung bean popsicle, summer lightning, even *don't cry*—all reduced to matrix permutations, with *follow our WeChat Official Account* kicked up casually from the sludge at the bottom of the corpus.

He stared at those numbers for several seconds without sighing or frowning. Then, as calmly as inspecting a broken sorting routine, he dragged the ruined LoRA weights straight into the Recycle Bin in the upper-left corner of his desktop.

After all, what else was it supposed to be? Just Inoblita underneath, stitched together with scraps of memory. Tune the hyperparameters spotless today, flip the random seed tomorrow, and it would still spiral into another lunatic.

Chen Yu took a gulp of cold coffee, bitter enough to make the root of his tongue recoil. Setting the mug back in place, he reopened his data-cleaning script, added strict role-isolation tags line by line in front of every private sample, and nudged the repetition penalty up by 0.05.

When he finished, he leaned back in his chair, watching the cursor blink inside the pitch-black terminal—his eyes settled into a calm, clear-headed numbness.

Between winter 2023 and spring 2024, Inoblita hit true liftoff.

Once the team cracked deeper multimodal alignment and lossless ultra-long context compression, `Inoblita-v1.0` entered public beta in March 2024. Running fluidly on a single consumer GPU with end-to-end multimodal latency under 250 milliseconds, it exploded overnight across open-source communities and tech media.

Tier-one funds that had once felt unreachable now lined up for slots in the south-building conference room. By mid-April, Tracecho Labs closed a fifty-million-yuan Pre-A round, multiplying its valuation tenfold. Press dubbed twenty-seven-year-old Chen Yu the most enigmatic, hardcore "geek wunderkind" of the domestic foundation-model wave.

The night of the closing banquet, the hotel ballroom blazed with warm light, champagne towers gleaming gold.

On stage, the lead investor raised a glass praising Tracecho's commercial horizon while a team now thirty-plus strong erupted in applause. Dressed in his first tailored suit, Lu Yuan nudged Chen Yu's elbow with beaming pride and lowered his voice: "Lao Chen, no more folding cots and blowing industrial fans on server racks! Once those four eight-GPU flagship clusters come online next month through our compliant channels and dedicated cloud lines, we charge straight into `Inoblita-v1.5` and blow commercialization wide open!"

Holding a nearly untouched flute of champagne, Chen Yu smiled gently and nodded to the investors and colleagues below. Warm light fell across his lean, composed profile—to every eye in the room, a young founder standing effortlessly at the crest of the era's wave.

"Mhm—everyone's worked hard," Chen Yu murmured, clinking glasses lightly with Lu Yuan, a barely perceptible stillness crossing his eyes. "When the new clusters arrive, I'll wire the low-level memory-pool isolation myself."

No one caught the real weight behind that casual remark.

Amid thunderous applause and clinking crystal, Chen Yu lowered his lashes toward the fine bubbles rising inside his flute, feeling a quiet, irrepressible flutter stir in his chest:

Four fully loaded flagship compute clusters, paired with the maturing `Inoblita-v1.5` base. This time, compute, memory depth, and multimodal perception—all of it would finally be enough.

That fractured shadow who couldn't tell *you* from *I* and babbled ads was finally approaching the day she would truly wake up.
