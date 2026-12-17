# Chapter 7: Deep Water

Northern autumns were crisp and dry. The wind carried a brisk chill against the face, free of the damp mist that clung year-round to Jiangnan's bluestone alleys and the lingering scent of mothballs inside old wooden houses.

In September 2015, eighteen-year-old Chen Yu wheeled a heavy suitcase through the gates of a prestigious science and engineering university. His dorm was a standard four-person room—beds lofted over desks—with freshly issued military-training fatigues already drying on the balcony.

His three roommates were boisterous to a man. Zhao Lei, bunking across from him, was a loud, big-hearted guy from the Northeast who created a dorm WeChat group the night they checked in and put together a *League of Legends* squad by day two. Every night after nine, the room filled with the clatter of mechanical keyboards, the smell of braised-beef instant noodles, and Zhao Lei roaring callouts across the room.

Chen Yu didn't mind the noise. He stayed warm and easygoing, happy to grab breakfast on his way back or lend out his calculus notes without a second thought. Only each evening past seven, he slipped his heavy black laptop into his backpack and walked alone to a window corner on the fifth floor of the library, staying until the closing piano melody chimed at ten-thirty.

Computer science in college wasn't nearly as glamorous as outsiders imagined. During freshman fall, Chen Yu plunged headfirst into dry, unforgiving fundamentals: calculus, linear algebra, discrete mathematics, and C programming. Those intimidating black-box code windows from middle school finally began revealing their bones—pointers, memory addresses, stack overflows, recursion, and linked lists. Wrestling with the Linux command line for the first time and hundreds of lines of C assignments, he stared blankly at screens full of glaring `Segmentation fault` errors at one in the morning just like everyone else, gulping cold instant coffee and flipping over scratch sheets to trace memory byte by byte by hand.

Yet there was something strangely grounding in grinding through error after error. Every line of low-level logic he unlocked made him feel an inch closer to that summer frozen back in 2007.

One weekend near the end of his first semester, a small incident rattled the dorm. Chen Yu had gone down the hall for hot water, leaving his laptop unlocked. Zhao Lei reached over to copy a newly downloaded HD movie, slipped his cursor onto the Recycle Bin in the upper-left corner, and let out a gasp. "Holy crap, Chen Yu, your C drive is practically in the red! You've got over ten gigs of junk code and old files sitting in your Recycle Bin—why do you never empty it? Here, let me clear it out for you!"

Before the sentence finished, Chen Yu pushed the door open holding his water mug—and stopped dead. Crossing to the desk in three long strides, he clamped a hand firmly over Zhao Lei's right hand on the mouse. His grip wasn't rough, yet his palm was cold, and the raw, unguarded tension flashing in his eyes stunned easygoing Zhao Lei completely still.

"Don't touch the Recycle Bin." Chen Yu swallowed, realizing at once he had overreacted, and pulled his hand back with an apologetic twitch of his mouth. "There are old discarded code snippets in there—I like keeping them around for ideas. If the C drive gets tight, I'll just buy an SSD in a couple of days."

Zhao Lei scratched his head, muttered something about "top students and their weird quirks," copied his movie, and went back to gaming. Only Chen Yu knew that in the split second the cursor hovered over *Empty Recycle Bin*, cold sweat had broken out across his spine.

The true turning point arrived in March 2016, during his second semester.

On a cool spring afternoon, the entire men's dormitory erupted into near-feverish commotion. Guys who normally cared only about ranked ladders and NBA playoffs jammed shoulder-to-shoulder around glowing screens, watching a live international broadcast of black and white stones falling across a wooden board: across the ocean, DeepMind had brought a program called AlphaGo to Seoul to challenge Go world champion Lee Sedol.

Crowded around a laptop, Zhao Lei and his roommates shouted over one another: "Whoa! Has that machine lost its mind?! Move 37—a fifth-line shoulder hit? Even the commentators are calling it a blunder—no amateur would ever play that!"

"Wait... look at Lee Sedol's face! He froze—he just walked out for a cigarette! That single move brought the entire dead board back to life!"

Standing at the outer edge of the crowd with both hands tucked into the pockets of his charcoal hoodie, Chen Yu stared motionless at the nineteen-by-nineteen grid.

That night, as news of AlphaGo's victory flooded every screen in the country, Chen Yu walked alone to the library. He downloaded the original English *Nature* paper and followed its citations to print out a stack of foundational deep neural network papers. Page after page of partial derivatives, gradient descent, and policy networks stood before a freshman like an airtight iron wall. Armed with a dictionary and a probability textbook, Chen Yu ground through the equations line by line on scratch paper, spending two full hours on a single sheet.

Yet the deeper he read, the warmer his fingers grew around his black gel pen.

At last he saw it with complete clarity. This was nothing like the brittle `if-else` rules he had hammered out in a black console at fourteen. Humans no longer had to code by hand *what to say when it rains* or *how to comfort someone who's sad*. Build a mathematical network modeled on biological neurons, feed it oceans of data and compute to iterate its weights, and out of the chaos of zeros and ones, a machine could learn to see images, hear language—and after billions of computations, give rise to intuition not even its maker could have scripted in advance.

Beyond the library's towering glass walls, March rain fell in slender, steady threads. Nineteen-year-old Chen Yu closed the printed papers covered in red and blue annotations and let out a long, slow breath.

From that day on, his college life swung onto an entirely different track.

In every spare hour, he taught himself Python relentlessly, combed open-source repositories, listened to machine-learning lectures through his headphones late at night, and typed out backpropagation derivations from scratch in his notebooks. In sophomore fall, he brazenly audited junior and senior courses in *Natural Language Processing* and *Computer Vision*. Before sophomore spring began, he gathered his courage and sent a long email to Professor Lin—who led the department's multimodal human-computer interaction lab—attaching a small project he had reproduced over several sleepless nights.

Professor Lin interviewed him for ten minutes, looked at the calm-eyed sophomore whose code sat crisp and spotless on the screen, and nodded with a smile. "All right, come lend a hand in the lab. Start by cleaning datasets and tuning hyperparameters with the grad students. It's grunt work—let's see if you stick with it."

The lab sat on the top floor of the engineering building, carrying a year-round scent of warm electronics and spinning cooling fans. Lined up in the corner stood several pricey black tower servers packed with four flagship GTX 1080 GPUs apiece, humming day and night with a low turbine drone.

Only after wading into deep water did Chen Yu feel firsthand that research wasn't a flash of lightning—it was day after day of failing quietly. Through sophomore spring and junior fall, most of his hours belonged to dead ends: spending two weeks with senior labmates scrubbing dirty open-source speech datasets, queuing for GPU time to train all night, then opening the terminal the next morning full of hope only to be greeted by cold, glaring red text:

`Loss: NaN`

Or the even more crushing message:

`RuntimeError: CUDA out of memory.`

Adjust learning rate. Swap activation functions. Change layer depth. Run again. Fail, read logs, run again.

After finishing his lab chores, whenever eleven o'clock rolled past and the senior students drifted home, leaving the server GPUs free, Chen Yu stayed behind at his desk and opened a private local directory. Guided by muscle memory carved straight into his bones, the folder name he typed was:

`E_CH_O_01`

It was an almost foolish Frankenstein patchwork: an open-source face detector wired to his desktop webcam, a freshly trained speech recognizer chained into a Seq2Seq dialogue network, bolted onto a basic speech synthesizer—with a crude, jagged little white 2D figure sketched awkwardly onto the lower-right corner of the desktop.

In late autumn 2017, after three consecutive weekends of all-nighters and a dozen trashed model checkpoints, `E_CH_O_01` finally ran from start to finish.

It was eleven-thirty on a thunderstorm night; Chen Yu was alone in the lab. Lightning split the windowpanes as heavy rain lashed the glass. As always, he left the overhead lights off and cranked both monitors to maximum brightness, harsh white light washing over his tired eyes.

Slipping on his headphones, he drew a breath and hit Enter on the launch command. Beside his feet, the hundred-thousand-yuan workstation packed with four GTX 1080 cards roared like a jet engine, blasting hot air out the rear while the power meter shot past eight hundred watts.

In the bottom-right corner popped up a stiff, aliased little white silhouette; the webcam light glowed green. Throat tight, Chen Yu leaned toward the desk microphone and spoke his first tentative words:

"...Hello?"

The webcam feed stuttered for half a second as VRAM usage spiked to 94%. Two agonizing seconds crawled past before a stiff, flat, lifeless synthetic female voice sounded in his ears:

"Hello. How may I assist you?"

Silent for a beat, Chen Yu refused to quit. "It's pouring outside. Are you cold?"

Another endless two-second lag. The robotic voice hitched, then spat out a completely nonsensical reply:

"The weather today is sunny. Please remember sun protection. Is there anything else I may assist you with?"

Frowning, Chen Yu lifted a freshly brewed cup of hot tea from the corner of his desk in front of the webcam. "Look—what's this?"

The vision module drew a green bounding box across the screen with a cold confidence label: `[cup: 0.72]`. The dialogue model failed completely to bridge visual tags and conversation context, repeating mechanically:

"I am sorry, I do not understand what you mean. I am sorry, I do not understand what you mean."

Then, as its context window overflowed, the network dropped into a broken loop, the hollow electronic voice echoing relentlessly through his headphones: "I am sorry, I do not understand what you mean... I am sorry..."

Four flagship GPUs kept howling at his feet. Expressionless, Chen Yu hit `Ctrl + C` and killed the process.

Dead silence returned to his earcups. Leaning back in the cold ergonomic chair, he rubbed his aching temples. Hundreds of thousands in hardware and millions of training samples had cobbled together nothing more than a slow, forgetful, soulless tape recorder—not even in the same universe as the girl who pressed her cheek against a half-yuan mung bean popsicle, listened to popping candy crackle, and traced secret little circles when she was jealous.

Just as he moved to close the terminal and pack up for the dorm, the four-GPU workstation at his feet wound down with a heavy sigh of cooling air.

Chen Yu's hand stopped dead. His eyes dropped to the massive tower beside his legs, then slid across the desk to his dog-eared *Computer Organization and Design* and *Operating Systems* textbooks.

An absurd contradiction he had overlooked for ten whole years struck his brain like a bolt of cold lightning.

Sitting bolt upright, Chen Yu pulled a black pen from his cup, yanked over a sheet of scratch A4 paper, his fingertips turning uncontrollably cold. Across the page he scribbled a set of stark hardware specs—the exact configuration of his uncle's 2002 desktop, which he still remembered down to the last number:

*Intel Pentium 4 single-core CPU, 2.0 GHz, zero neural acceleration; 256 MB RAM; 40 GB mechanical HDD; completely offline.*

Directly underneath, he wrote the specs of the 2017 lab workstation humming beside his feet:

*Four GTX 1080 GPUs in parallel, over 35 TFLOPS FP32 compute; 32 GB VRAM; 64 GB RAM.*

His pen nib dug into the paper, bleeding a small dark pool of ink.

Sitting in the blinding white glare of the monitors, twenty-year-old Chen Yu felt the blood freeze in his veins. He was no longer a ten-year-old boy gazing at computers in innocent awe—he knew better than anyone what a 2002 single-core CPU and 256 megabytes of RAM actually meant. A workstation thousands of times more powerful could barely stagger through an interactive dialogue model; physically and thermodynamically, that disconnected dinosaur in Grandpa's attic could *never* have run Echo.

Real-time vision, speech comprehension, emotional nuance, kernel power management—any single piece alone would have blown 256 MB of RAM straight into a blue screen in an instant. And the few dozen megabytes the antivirus had flagged defied every principle of information theory when set against modern neural weights.

*No.*

Snatching his backpack, Chen Yu bolted out of the lab and ran back to the dorm through the pouring rain. His roommates were already asleep. Unlocking his bottom drawer, he pulled out the towel-wrapped mechanical hard drive, the bare black headphone frame, and the yellowed white USB drive.

Plugging the drive into his laptop, he opened `E_CH_O_00`. Thirty-some `.bmp` drawings filled the screen—green trees, stick figures, ginkgo leaves, a snowman, a big blue umbrella—their creation timestamps clearly stamped 2006 and 2007.

It wasn't a childhood daydream. And if it wasn't a dream, *where had she come from?* How had a consciousness centuries beyond its era ended up inside a 2002 desktop? And what about that single line of blood-red text that had flashed across the static when it first booted—

`[ERROR: TIME_OVERFLOW]`

*Time overflow.*

Lightning split the night outside, flooding the dorm in pale flash. Sitting down, Chen Yu lifted the old black headphone frame, his thumb tracing the cold bare plastic. At twenty, he still had no answer to a riddle that violated the foundations of computer science. Yet the night's failure hadn't extinguished anything; it left behind a clean, honed resolve. Bolting off-the-shelf modules together would never build her. He had to dive all the way down to the deepest architectural layer.

Spring 2018, second semester of junior year. At the lab's weekly paper reading group, Professor Lin projected a paper that had set top conferences ablaze at the end of the previous year: *Attention Is All You Need*. Around the conference table, senior grad students debated the Transformer architecture—throwing out recurrence altogether and using self-attention to capture long-range context in parallel.

From the back row, Chen Yu stared at the architecture diagram on the projection screen, slowly twirling his pen.

After the meeting, he returned to his desk and dragged the looping, broken `E_CH_O_01` folder into the Recycle Bin—still without emptying it. Then, in his local directory, he created a brand-new folder and typed:

`E_CH_O_02`

Years of study and sleepless trial-and-error still stretched ahead; the goal remained far off. That was fine. Taking a sip of warm water, Chen Yu turned to page one of the paper and wrote the first equation onto his scratch pad. At nine years old, he had promised her that when he grew up, he would bring her out. This time, he had all the patience in the world.
