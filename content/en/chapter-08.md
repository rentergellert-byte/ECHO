# Chapter 8: Attention Is All You Need

Chen Yu printed out *Attention Is All You Need* three separate times.

The first copy grew dense with red and blue ink in his junior-year lab until its corners frayed into fuzz; the second carried him through the freezing winter after direct admission to grad school, its pages stuffed with hand-derived multi-head attention matrices; the third hung pinned with two rusted thumbtacks straight onto the corkboard in front of his graduate desk. Whenever code blew up at two or three in the morning and his eyes stung too badly to stay open, all he had to do was look up and see that spare, almost arrogant English title.

*Attention Is All You Need.*

In autumn 2019, twenty-two-year-old Chen Yu entered graduate school, staying on in Professor Lin's lab.

He had thought gripping this new key—the Transformer—would unlock the door back to the past. Yet wading into the cutting edge of academia proved colder than he had imagined. In the summer of 2020, OpenAI released GPT-3: 175 billion parameters, a single training run estimated in the millions of dollars across thousands of top-tier GPUs burning nonstop for weeks. The day the paper dropped, silence gripped the lab. Several PhD seniors stared at the ruthless curve of the *Scaling Law* and tossed six months of small-model drafts into the trash with bitter laughs.

Compute was king. Bigger parameter counts, oceans of data, pricier GPUs—the larger the pile, the more startling the intelligence that emerged. Meanwhile, in this modest top-floor university lab, Chen Yu and a dozen labmates still set phone alarms in their WeChat group just to fight for turns on two servers holding eight V100 GPUs total.

Sitting at his dim workstation, staring at the compute figures in the paper, Chen Yu felt an almost crushing smallness for the first time. Yet every time the tyranny of brute-force scale threatened to bury him, Grandpa's sweltering attic floated back into view—along with an old Pentium 4 tower with no discrete GPU and a mere 256 megabytes of RAM.

*No.* His thumb brushed the yellowed white USB drive in his pocket. If intelligence could only be bought by stacking endless GPUs and bloated weights, how had that disconnected relic ever held *her*? There had to be another way: sparse attention, radical weight compression, and dynamic memory that ran as lean and nimble as a human brain.

Through three years of grad school, Chen Yu became the lab's most driven—and quietest—outlier. While everyone else cranked out quick papers and polished resumes for 400,000-yuan big-tech recommendation jobs, he buried himself in a cold, unglamorous frontier: low-compute sparse attention and long-horizon multimodal memory. Top conferences rejected his submissions twice, reviewers sneering coldly that his experiments lacked large-scale compute backing. To keep his custom-modified `E_CH_O_02` framework alive, he slept fully dressed on a folding cot in the server room, jolting awake at three in the morning to GPU crash alarms to hunt memory leaks line by line.

Over those three years he thinned out noticeably, dark hollows settling permanently beneath his eyes. All that never changed was cranking his screen brightness to maximum on thunderstorm nights—and over sixty gigabytes of dead code, failed checkpoints, and rejected paper drafts piling up inside his Recycle Bin, never once emptied.

In June 2022, Chen Yu finished his master's degree. Backed by ironclad code and two heavyweight first-author conference papers, he landed Special Offers from two tech giants—450,000 yuan a year building short-video feeds and ad click-through predictors. At graduation dinner, roommates urged him to sign immediately and save for a down payment. Chen Yu listened quietly, and the very next morning sent both HR teams polite emails turning them down. He had no desire to spend the next decade predicting which advertisement a stranger would click next.

That same month, along a willow-cotton-dusted walkway outside the engineering building, he intercepted Lu Yuan, a senior labmate on his way to a big-tech systems engineering job.

A year older, buzz-cut and sharp-tongued, Lu Yuan was a systems fanatic who could wring miracles out of low-level CUDA kernels and distributed inference. When Chen Yu pitched leaving big tech to start a company building "a lightweight multimodal AI companion with long-term memory and real-time emotional resonance," Lu Yuan nearly spat out his iced black tea.

"Have you lost your mind?" Lu Yuan frowned, dumping cold water straight over the idea. "It's 2022! Look how frozen the market is—even the Four AI Dragons that raised billions are bleeding cash, and VCs bolt the second they hear 'AI startup'! Between the two of us we can't even scrape together half a million yuan. What are we supposed to buy GPUs with—air?"

"We don't need thousands of GPUs." Chen Yu handed over a thick sheaf of architecture sketches, his eyes calm. "We're not fighting giants over general trivia. We lock in on ultra-low-latency multimodal perception, sparse attention, and dynamic long-term memory. Lu Yuan, you write low-level kernels—you saw the compression ratios on my sparse matrix benchmarks. In engineering terms, this path holds."

Lu Yuan flipped through the pages dense with equations and VRAM budgets, his brow knitting deeper and deeper. Five full minutes crawled by in silence. Lifting his eyes to the quiet, stubborn fire burning behind Chen Yu's gaze, he swore under his breath, pulled out his phone, and deleted his big-tech offer email clean.

"Fine. I'll roll the dice with you. Worst case, I crawl back to writing CRUD code next year to pay off debt."

In July 2022—fifteen years to the month since ten-year-old Chen Yu had lost Echo—a tiny acrylic plaque went up outside a north-facing, sunless forty-square-meter partitioned office on the fifth floor of a peeling incubator park at the edge of the northern city: *Tracecho Labs*. Total headcount: three—Chen Yu, Lu Yuan, and Xiao Zhou, a senior-year intern Lu Yuan had roped in.

Early startup life proved far harsher than grad school. Rent, power bills, and cloud GPU invoices struck like clockwork on the first of every month, while polite, freezing scrutiny inside venture-capital boardrooms pressed down like iron plates.

One late-September afternoon, wearing a dark-blue shirt washed pale at the collar and lugging a heavy demo laptop, Chen Yu stepped into the thirty-sixth-floor conference room of a premier USD fund in the CBD. It was the thirty-seventh firm he had pitched.

Traffic crawled far below the floor-to-ceiling windows; the AC hummed briskly. Across the table sat managing partner Zhao Mingxuan—early forties, gold-rimmed glasses, rolling a Montblanc pen between his fingers. Running off a single rented RTX 3090 cloud node, Chen Yu demoed real-time voice and screen-vision interaction, holding end-to-end latency under three hundred milliseconds.

Watching the demo finish, Zhao Mingxuan leaned back into his leather chair with a polite, razor-sharp smile. "Mr. Chen, I'll be straight with you. Your sparse attention and VRAM compression kernels are gorgeous—pushing multimodal latency that low on a single card puts you near the very top domestically."

Chen Yu's fingers tightened slightly around the rim of his laptop.

"However," Zhao shifted gears, tapping his Montblanc against the cover of the pitch deck, "'long-term personal memory' and 'emotional companionship'—strip away the buzzwords, and you're selling a fancier QQ Pet. Who's paying recurring money to chat with code? Next year phone makers bundle something free into their OS, and how do you survive?"

He leaned forward, sliding a tempting lifeline across the table. "Tell you what, Mr. Chen. Cut all that flashy memory and emotional-interaction fluff. Keep only the edge inference acceleration engine and pivot into a B2B inference SDK for automakers and phone OEMs. Nod today, we take it to IC next week, and five million yuan in angel cash hits your account to keep the lights on."

The room fell so quiet the central air hummed loud in the stillness.

Less than ten thousand yuan sat in the company bank account. Next month's rent and cloud GPU bill loomed days away; Lu Yuan had been living on boiled dried noodles for two straight weeks. One nod, and five million would land immediately. Tracecho Labs would live.

Chen Yu looked down at his right hand resting on his knee. Under the cold white lights, the pale old scar across his palm showed faintly. Cutting long-term memory and emotional resonance meant carving out the very foundation of Echo's existence, leaving nothing behind but a hollow acceleration engine built to print money for investors.

Lifting his gaze to meet Zhao Mingxuan's appraisal, his voice stayed quiet—and utterly immovable. "I'm sorry, Mr. Zhao. Low-level kernels are just the skeleton. Letting a machine remember a person and understand what they feel is the only reason we founded Tracecho. We're not cutting that module."

Zhao paused for two beats, then snapped the pitch deck shut and rose politely to extend his hand. "You've got passion, Mr. Chen, but venture capital invests in moats. Best of luck."

Stepping out of the tower into evening rush hour, the subway packed shoulder to shoulder. Gripping a cold plastic overhead strap and staring at his blurred, exhausted reflection in the dark window glass, Chen Yu wondered for the first time if he was simply being too selfish.

What finally shoved them to the cliff's edge was a stormy late-October night.

Past nine o'clock, icy autumn rain and gale winds battered the windows. A scarlet billing warning flashed across the monitor from their cloud GPU provider: *Balance under 500 yuan. If unpaid within 48 hours, all cloud nodes and temporary training data will be forcibly reclaimed and wiped.* Chen Yu checked the corporate bank account: 3,124.80 yuan—not even enough for next month's rent.

Crouching beside a humming secondhand water dispenser in the corner, Lu Yuan brewed two cups of instant beef noodles and handed one over. The overhead lamps were off; as always, Chen Yu's twin monitors glowed at maximum brightness, casting harsh white light over two young, hollowed-out faces.

Slurping noodles in long silence, Lu Yuan finally jammed his plastic fork into the paper cup, his voice hoarse. "Chen Yu, let me level with you. Thirty-seven funds, not a single yes. Next week we miss rent, the servers die, and we won't even have a box to run the demo on. I'm not blaming you—but have you ever thought maybe the VCs are right? Maybe this era only wants tools that make cash fast. Fall recruiting hasn't closed yet. Should we... call it quits? Send out your resume tomorrow and big tech will still fight over you."

Outside, chalk-white lightning tore the sky open, followed by a deep roll of thunder. Inside hung only the salty smell of noodle seasoning and the weak drone of secondhand PC fans.

Chen Yu set down his fork, looking at his faintly trembling right hand, then up at the brimming, never-emptied Recycle Bin in the upper-left corner of his screen. Six years of middle and high school, four years of undergrad, three years of grad school, four months of bootstrapping—he hadn't slacked for a single day or taken a single shortcut, yet reality stood like a smooth, freezing iron wall without so much as a hairline crack. Lu Yuan was eating instant noodles and sleeping on a cot beside him; he had no right to drag a brother's future down into his own obsession.

Closing his eyes, Chen Yu drew a deep breath, ready to force out the rasping words: *Okay. Back up the data tomorrow, and we'll wrap it up—*

His phone, silent on the corner of the desk all night, suddenly chimed.

A GitHub email notification. To save compute earlier, the two of them had open-sourced their lean "Minimalist Sparse Attention + Edge Dynamic Memory Cache" module. Just now, a renowned researcher at a flagship Silicon Valley lab had retweeted their repo with a single line of English praise: *Unbelievably elegant VRAM compression and long-context memory scheduling—how on earth did you push multimodal latency under 300ms on a single 3090?*

Lu Yuan snatched the phone, eyes flying wide. "Holy shit! He shared us on Twitter—we just jumped four hundred stars in an hour!"

It was only a tiny spark—it couldn't pay tomorrow's rent—yet in that despairing rainstorm night, it jolted two freezing hearts back to life. Swallowing the words *let's quit*, Chen Yu gritted his teeth and wired the five thousand yuan his parents had sent for a winter coat straight into their cloud GPU account, buying half a month more of breath.

"One more month," Chen Yu rasped. "Just one. If nobody backs us by the end of November, I'll concede."

Lu Yuan blew out a breath and downed the cold noodle broth in one gulp. "Screw it—we're broke anyway. One more crazy month!"

Neither of them could have imagined that thirty days later, a hurricane would turn the entire world upside down.

On November 30, 2022, OpenAI released ChatGPT. Overnight the planet ignited. The very Transformer architecture Chen Yu had pinned to his corkboard for four years crossed its phase-change threshold. Within two months, monthly active users reportedly surged past a hundred million as capital, press, and ambition crashed like a burst dam into AI.

By early spring 2023, Tracecho Labs' once-silent phone rang off the hook. The very firms that had sipped iced Americanos and turned them away came rushing back—in the sudden gold rush, dozens of startups merely wrapped foreign APIs, while hardcore teams like Chen Yu and Lu Yuan—who had ground out four years of custom kernels in the winter cold with a lean sparse architecture and thousands of GitHub stars—were rare as phoenix feathers.

In mid-February, under clear post-snow skies, a razor-sharp tier-one early-stage fund signed their angel round: twelve million yuan.

In March, Tracecho Labs moved out of its windowless partition into a sunlit south-building office lined with floor-to-ceiling windows, dedicating its core budget to a climate-controlled server room housing an owned compute cluster—two fully loaded eight-GPU A800 servers acquired through compliant channels, paired with a high-speed NVMe array.

The evening the new server room powered on, Lu Yuan dragged their two newly hired algorithm engineers downstairs for copper-pot mutton hotpot; Chen Yu smiled and promised to follow as soon as he finished tuning thermal profiles. Once the office emptied, he pushed open the heavy glass door of the server room alone. Crisp chilled air met his face as two black racks stippled with dense green LEDs breathed out a steady, low, powerful hum.

From a 256-megabyte Pentium 4 in a dusty attic seventeen years ago to a compute array capable of carrying tens of billions of parameters—he had finally built the "giant mansion" he had promised her, with his own two hands.

Stepping back out to his wide desk as city lights bloomed beyond the glass, Chen Yu pinned his yellowed, frayed copy of *Attention Is All You Need* onto the new corkboard and pulled the fifteen-year-old white USB drive from his backpack, setting it beside his keyboard.

Hands resting on the mechanical keys, he first created the team's shared commercial multimodal base repository on the public cluster root: **Inoblita**. The company name—*Tracecho*—hid *echo* inside its English letters as a monument facing the world; yet a commercial model sent out to chat with strangers could never wear her name.

Once the public directory was set and the floor confirmed empty, he quietly carved out a private compute partition deep in the bare-metal layer of the two A800 servers—air-gapped from the public internet and locked behind a personal hardware key.

Inside that dark, private root directory, Chen Yu typed a project name meant for his eyes alone:

`E_CH_O_03`

The terminal cursor blinked silently in the black window, waiting for the very first training command to fall.
