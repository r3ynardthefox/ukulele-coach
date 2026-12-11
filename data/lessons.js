// The curriculum. Each lesson: id, title, goal, steps[], tool (embedded widget),
// why (a short theory note shown only when it helps), tip.
// Tool types: chord {names}, play {pattern,bpm,chords,barsPerChord,strums},
// tuner {}, link {href,label,text}.
export const UNITS = [
  {
    id: 'u0', title: 'Getting started', blurb: 'Meet the instrument, hold it comfortably, tune it, strum it.',
    lessons: [
      {
        id: 'meet', title: 'Meet your ukulele', goal: 'Know what each part is called and the names of the four strings.',
        steps: [
          'The big hollow part is the body. The hole in it is the soundhole, which lets the sound out.',
          'The long part is the neck. The metal strips across it are frets.',
          'At the end of the neck is the headstock, with four tuning pegs. Turning a peg tightens or loosens a string.',
          'Hold the uke facing you. From the string nearest your face to the one nearest the floor, the strings are G, C, E, A.',
          'Tap each string name below to hear it, then pluck the same string on your uke.',
        ],
        tool: { type: 'tuner' },
        why: 'Most ukuleles use “re-entrant” tuning: the G string is higher than the C next to it. That is why a strummed uke sounds bright and sparkly instead of deep.',
        tip: 'Remember the strings with the phrase “My Dog Has Fleas”: G C E A, sung to the pitch of each string.',
      },
      {
        id: 'hold', title: 'Holding it', goal: 'Hold the uke so both hands stay relaxed.',
        steps: [
          'Sit up straight. Rest the body on your right thigh, or hold it against your chest.',
          'Your right forearm presses the body lightly against you. That is what holds the uke, not your left hand.',
          'Tilt the neck up a little, about the angle of a clock hand pointing to 2.',
          'Put your left thumb behind the neck, roughly behind the second fret. Your fingers curl over the top like a loose claw.',
          'Let go with your left hand. If the uke stays put, you are holding it right.',
        ],
        tool: null,
        why: 'Tension is the enemy of speed. A squeezing left hand gets tired fast and makes chord changes slow. Most of the stability comes from your right forearm.',
        tip: 'Left-handed? You can flip the uke over and swap the string order. Many players simply learn it right-handed: both hands work hard on a uke.',
      },
      {
        id: 'tune', title: 'Tune up', goal: 'Get all four strings in tune using the tuner.',
        steps: [
          'Open the tuner below and tap “Use microphone”. Allow microphone access when asked.',
          'Pluck the G string and let it ring. The needle shows whether you are flat (too low, left) or sharp (too high, right).',
          'Turn the G peg slowly. If the needle moves the wrong way, turn the other way.',
          'When the needle sits in the highlighted middle and the tuner says in tune, move to C, then E, then A.',
          'Go back and check all four once more. Tuning one string slightly pulls on the others.',
        ],
        tool: { type: 'tuner' },
        why: 'New strings stretch for the first week or two, so they keep going flat. Tune at the start of every practice. It also trains your ear to hear “in tune”.',
        tip: 'Always tune up to a note. If you are too high, go below it and come back up. The string holds its pitch better that way.',
      },
      {
        id: 'firststrum', title: 'Your first strum', goal: 'Strum all four open strings evenly, in time with the click.',
        steps: [
          'Curl your right hand loosely. Use the nail side of your index finger.',
          'Strum down across all four strings where the neck meets the body, not over the soundhole.',
          'The motion comes from your wrist, like flicking water off your fingers. Keep the arm mostly still.',
          'Press play below and strum down once on every click. Listen to the sound the app strums with you.',
          'Aim for all four strings evenly loud, and none buzzing.',
        ],
        tool: { type: 'play', pattern: 'down4', bpm: 60, chords: ['Am7'], strums: true },
        why: 'Strummed open, G C E A already makes a pleasant chord (Am7, also called C6). Strumming open strings lets you practise the right hand without any chord to hold.',
        tip: 'Strumming near the 12th–14th fret gives a warmer, rounder sound than strumming over the soundhole.',
      },
    ],
  },
  {
    id: 'u1', title: 'Pulse and rhythm', blurb: 'Feel the beat, count it, and strum on it. This is the most important unit.',
    lessons: [
      {
        id: 'beat', title: 'Find the beat', goal: 'Tap your foot and count 1 2 3 4 with the click.',
        steps: [
          'Press play. Just listen to four clicks: the first one is higher.',
          'Start tapping your foot on every click.',
          'Now count out loud: “ONE two three four, ONE two three four”, saying “one” on the high click.',
          'Keep going for a full minute. Close your eyes if it helps.',
        ],
        tool: { type: 'play', pattern: 'beats', bpm: 70, chords: [], strums: false },
        why: 'The beat is the steady pulse you tap your foot to. Beats come in groups called bars (or measures). Most songs have 4 beats in a bar, so you count 1 2 3 4 and start again. That is “4/4 time”.',
        tip: 'Counting out loud feels silly at first. Every good player did it. It is the fastest way to lock your hands to the beat.',
      },
      {
        id: 'tempo', title: 'Tempo and BPM', goal: 'Feel the difference between slow and fast tempos, and pick a practice tempo.',
        steps: [
          'Play the click at 60 BPM. That is exactly one beat per second.',
          'Use the + and − buttons to try 80, then 100. Count along at each tempo.',
          'Go back to 60. Almost everything new gets practised slowly first.',
        ],
        tool: { type: 'play', pattern: 'beats', bpm: 60, chords: [], strums: false },
        why: 'Tempo is how fast the beat goes, measured in BPM (beats per minute). Playing slowly and steadily is harder than it sounds, and it is what builds real control.',
        tip: 'A good rule: if you make a mistake more than once in a row, drop the tempo by 10 BPM.',
      },
      {
        id: 'downbeats', title: 'Down-strums on the beat', goal: 'Strum down exactly on every beat for 8 bars without stopping.',
        steps: [
          'Mute the strings by laying your left hand lightly across them. You will hear a “chk” sound, which is fine for rhythm practice.',
          'Press play. Strum down on every beat and count “1 2 3 4” out loud.',
          'Listen to the app strumming with you. Your strum should land on top of it, not before or after.',
          'Then take your left hand off and strum the open strings.',
        ],
        tool: { type: 'play', pattern: 'down4', bpm: 60, chords: ['Am7'], strums: true },
        why: 'The arrow grid shows one box per half beat. “D” means strum down; an empty box means rest. For now, every beat gets a down-strum.',
        tip: 'Never stop to fix a mistake. Keep the beat going and catch the next one. Keeping time matters more than every strum being perfect.',
      },
      {
        id: 'eighths', title: '“1 & 2 &”: adding up-strums', goal: 'Strum down on the numbers and up on the “&”s, with your hand never stopping.',
        steps: [
          'Count “1 & 2 & 3 & 4 &”, evenly, so the “&” falls exactly halfway between beats.',
          'Strum down on each number and up on each “&”. An up-strum mostly catches the A and E strings, and that is normal.',
          'Your hand moves like a pendulum: down, up, down, up. It never pauses.',
          'Start at 60 BPM. When 8 bars feel easy, try 70.',
        ],
        tool: { type: 'play', pattern: 'du8', bpm: 60, chords: ['Am7'], strums: true },
        why: 'Splitting each beat in half gives eighth notes. Downs land on the beat and ups land on the “&” in between. Keeping your hand moving all the time is the secret to every strum pattern later on.',
        tip: 'Use a looser wrist on the up-strum and a slightly firmer one on the down-strum. Downs are naturally a bit louder, and that helps the beat feel steady.',
      },
      {
        id: 'timing', title: 'Check your timing', goal: 'Run the timing check and see whether you tend to rush or drag.',
        steps: [
          'Open the Rhythm tab and go to “Timing check”.',
          'Set the tempo to 70 BPM with − and + next to Play.',
          'Tap “Calibrate at 70 BPM” and tap along with the click. It measures your phone’s audio delay at this tempo, so the scores are fair.',
          'Then tap “Start check at 70 BPM” and tap the big pad on every beat.',
          'Look at the marks: marks left of the centre line mean you were early (rushing), marks to the right mean late (dragging).',
          'Aim for an average within ±30 ms. Come back to this check every few days.',
        ],
        tool: { type: 'link', href: '#/rhythm?check=1', label: 'Open timing check', text: 'Tap along to the beat and see your timing drawn on a strip.' },
        why: 'Most beginners rush, speeding up without noticing. Seeing where your taps land teaches your ear what “on the beat” really feels like.',
        tip: 'Tap with the same hand motion you use to strum. Your brain learns it as one movement.',
      },
    ],
  },
  {
    id: 'u2', title: 'First chords', blurb: 'Four chords: C, Am, F and G7. Together they play hundreds of songs.',
    lessons: [
      {
        id: 'diagram', title: 'Reading a chord diagram', goal: 'Read any chord diagram and put your fingers in the right places.',
        steps: [
          'A chord diagram is a picture of the neck standing upright, facing you. The thick line at the top is the nut.',
          'The four vertical lines are the strings: G C E A from left to right.',
          'The horizontal lines are frets. The space between the nut and the first line is “fret 1”.',
          'A dot shows where a fingertip goes. Its number tells you which finger: 1 index, 2 middle, 3 ring, 4 pinky.',
          'A circle above a string means play it open, with no finger.',
        ],
        tool: { type: 'chord', names: ['C', 'F'] },
        why: 'Pressing a string just behind a fret makes it shorter, so the note goes up. Each fret raises the note by one semitone, the smallest step in Western music.',
        tip: 'Press just behind the fret wire, not on top of it and not in the middle. You need less pressure and get less buzz.',
      },
      {
        id: 'c', title: 'The C chord', goal: 'Play a clean C chord: all four strings ringing.',
        steps: [
          'Put your ring finger (3) on the A string at the third fret.',
          'Tap “Play each string” and pluck along one string at a time. Each string should ring clearly.',
          'If the E string is muted, arch your ring finger more so it stands on its tip.',
          'Press play on the strummer and strum down on each beat.',
        ],
        tool: { type: 'chord', names: ['C'], play: { pattern: 'down4', bpm: 60, chords: ['C'] } },
        why: 'A chord is three or more notes sounding together. C major is made of the notes C, E and G. Your uke plays G, C, E and C, which are those same three notes.',
        tip: 'Buzzing usually means a finger is too far from the fret or not pressing quite hard enough. Muted strings usually mean a finger is lying on them.',
      },
      {
        id: 'am', title: 'The Am chord', goal: 'Play Am cleanly, and hear how it differs from C.',
        steps: [
          'Put your middle finger (2) on the G string at the second fret.',
          'Strum it and listen. It sounds more serious than C.',
          'Play C for one bar, then Am for one bar, with the strummer.',
        ],
        tool: { type: 'chord', names: ['Am'], play: { pattern: 'down4', bpm: 60, chords: ['C', 'Am'] } },
        why: 'Am means “A minor”. Minor chords tend to sound sad or serious; major chords (like C) sound bright. Am (A C E) shares two of its three notes with C (C E G), so they sound good together.',
        tip: 'Say the chord name out loud on the first beat of each bar. It helps your hands get there in time.',
      },
      {
        id: 'f', title: 'The F chord', goal: 'Switch between Am and F without lifting your middle finger.',
        steps: [
          'Make Am: middle finger on the G string, second fret.',
          'Add your index finger (1) on the E string, first fret. That is F.',
          'Switch back and forth: lift only the index finger. The middle finger is your “anchor”.',
          'Play Am for one bar and F for one bar with the strummer.',
        ],
        tool: { type: 'chord', names: ['F'], play: { pattern: 'down4', bpm: 60, chords: ['Am', 'F'] } },
        why: 'Chords that share a finger position are easy to switch between. Look for anchor fingers whenever you learn a new pair of chords.',
        tip: 'Both fingers should come down at the same moment, not one after the other.',
      },
      {
        id: 'g7', title: 'The G7 chord', goal: 'Play G7 and hear it “pull” back to C.',
        steps: [
          'Index (1) on the E string, first fret.',
          'Middle (2) on the C string, second fret.',
          'Ring (3) on the A string, second fret. The three fingers make a little triangle.',
          'Play G7 for one bar, then C. Notice how C feels like coming home.',
        ],
        tool: { type: 'chord', names: ['G7'], play: { pattern: 'down4', bpm: 60, chords: ['G7', 'C'] } },
        why: 'The “7” adds a fourth note that creates tension. G7 is unstable and wants to resolve to C. Songs use this pull to sound finished at the end of a line.',
        tip: 'Place the index finger first, then drop the other two around it.',
      },
      {
        id: 'drill', title: 'One-minute chord changes', goal: 'Reach 30 clean changes per minute on each pair.',
        steps: [
          'Pick a pair: C↔Am, Am↔F, F↔C or C↔G7.',
          'Tap Start and allow the microphone. Strum the first chord once: the minute starts with that strum.',
          'Switch to the other chord and strum once, then switch back. Go as fast as you can while keeping it clean. Use one down-strum per chord: the app listens and counts each change. Stay quiet while you play, because talking can count too.',
          'Your best score for each pair is saved. Do 2–3 pairs a day.',
        ],
        tool: { type: 'link', href: '#/chords?drill=C-Am', label: 'Open the chord-change drill', text: 'A one-minute drill for any two chords. It shows both shapes, counts your changes by listening, and saves your best scores.' },
        why: 'Chord changes are what slow beginners down most. Short daily drills build “muscle memory”, so your fingers learn the shapes as one move, not three separate fingers.',
        tip: 'Look at where your fingers are going, not where they are coming from.',
      },
    ],
  },
  {
    id: 'u3', title: 'Strum patterns', blurb: 'Read a strum grid, add rests, learn the island strum.',
    lessons: [
      {
        id: 'grid', title: 'Reading a strum pattern', goal: 'Play “down, down-up” from the strum grid.',
        steps: [
          'Each box in the grid is half a beat: 1 & 2 & 3 & 4 &.',
          'D means strum down, U means strum up, and an empty box means skip.',
          'This pattern is D · D U D · D U: “down, down-up, down, down-up”.',
          'In an empty box, keep your hand moving but miss the strings.',
        ],
        tool: { type: 'play', pattern: 'ddu', bpm: 60, chords: ['C'], strums: true },
        why: 'Strum patterns are written on the eighth-note grid you learned in Unit 1. Since downs are always on numbers and ups on “&”s, your pendulum motion already “knows” where each strum goes.',
        tip: 'Say the pattern out loud as you play: “down, down-up, down, down-up”.',
      },
      {
        id: 'ghost', title: 'The missed strum', goal: 'Skip a down-strum on beat 3 without breaking your pendulum.',
        steps: [
          'Look at the grid: D · D U · U D U. Beat 3 has no strum, but the “&” of 3 does.',
          'Your hand still moves down on beat 3. It just swings past the strings without touching them.',
          'Play it very slowly at 50 BPM, counting “1 & 2 & 3 & 4 &” out loud.',
        ],
        tool: { type: 'play', pattern: 'island', bpm: 50, chords: ['C'], strums: true },
        why: 'The missed strum creates syncopation, an accent off the beat. It is what gives many ukulele songs their bounce.',
        tip: 'If you get lost, stop strumming but keep your hand moving, then join back in on beat 1.',
      },
      {
        id: 'island', title: 'The island strum', goal: 'Play the island strum smoothly at 80 BPM.',
        steps: [
          'This is the same pattern as last lesson: down, down-up, up-down-up.',
          'Start at 60 BPM on a C chord. Raise the tempo by 5 BPM each time you get 8 bars clean.',
          'Try it on Am, then F.',
        ],
        tool: { type: 'play', pattern: 'island', bpm: 60, chords: ['C'], strums: true },
        why: 'This is the most common ukulele strum. It fits a huge number of pop and folk songs at medium tempos.',
        tip: 'Accent the first down-strum of each bar slightly. It helps you and anyone singing along keep track of where beat 1 is.',
      },
      {
        id: 'patternchanges', title: 'Patterns over chord changes', goal: 'Keep a pattern going while switching chords every bar.',
        steps: [
          'Play C for one bar and Am for one bar, using down, down-up.',
          'Switch on the last “&” of the bar. That up-strum can be on open strings while your fingers move. Nobody will notice.',
          'When it is steady, switch the pattern to the island strum.',
        ],
        tool: { type: 'play', pattern: 'ddu', bpm: 60, chords: ['C', 'Am', 'F', 'C'], strums: true },
        why: 'Real players “cheat” the last up-strum before a chord change. Moving your fingers early keeps the beat steady, and that matters more than a perfect strum.',
        tip: 'The next chord is shown on screen ahead of time. Glance at it during beat 4.',
      },
    ],
  },
  {
    id: 'u4', title: 'Playing progressions', blurb: 'Chord progressions are the backbone of songs. Learn the classics.',
    lessons: [
      {
        id: 'numbers', title: 'Chords have numbers', goal: 'Play I–IV–I–V7 in C and know why it works.',
        steps: [
          'Play C, F, C, G7, one bar each, with down-strums.',
          'Notice how G7 at the end makes you want to start again on C.',
          'Loop it for two minutes. Try humming any melody over it.',
        ],
        tool: { type: 'play', pattern: 'down4', bpm: 70, chords: ['C', 'F', 'C', 'G7'], strums: true },
        why: 'In the key of C, the notes are C D E F G A B. A chord built on the 1st note is “I” (C), on the 4th is “IV” (F), on the 5th is “V” (G), and on the 6th is “vi” (Am, lowercase because it is minor). Many songs use the same numbers, so learning them by number lets you play them in any key.',
        tip: 'I–IV–V is the foundation of blues, folk, country and early rock’n’roll.',
      },
      {
        id: 'fifties', title: 'The ’50s progression', goal: 'Play C–Am–F–G7 with down, down-up.',
        steps: [
          'Four chords, one bar each: C, Am, F, G7.',
          'You already know every change in it. The new one is F → G7: move all three fingers together.',
          'Start with down-strums, then switch to down, down-up.',
        ],
        tool: { type: 'play', pattern: 'ddu', bpm: 70, chords: ['C', 'Am', 'F', 'G7'], strums: true },
        why: 'I–vi–IV–V is called the ’50s or doo-wop progression. Dozens of classic songs from the 1950s and 60s are built entirely on it.',
        tip: 'Practise the hardest change (F → G7) on its own in the one-minute drill.',
      },
      {
        id: 'pop', title: 'The pop progression (and the G chord)', goal: 'Learn G and play C–G–Am–F.',
        steps: [
          'G: index (1) on the C string, second fret. Ring (3) on the E string, third fret. Middle (2) on the A string, second fret.',
          'Compare it with G7: a triangle pointing the other way.',
          'Play C, G, Am, F, one bar each, with the island strum.',
        ],
        tool: { type: 'chord', names: ['G'], play: { pattern: 'island', bpm: 70, chords: ['C', 'G', 'Am', 'F'] } },
        why: 'I–V–vi–IV is probably the most used progression in modern pop. Start it on Am instead (vi–IV–I–V) and the same four chords sound moodier.',
        tip: 'Too hard at tempo? Play two bars of each chord: that gives you twice as long to get there.',
      },
      {
        id: 'yourown', title: 'Make your own song', goal: 'Write a 4-chord loop and play it for 5 minutes without stopping.',
        steps: [
          'Pick any four of C, Am, F, G, G7 in any order. Start or end on C to make it sound “home”.',
          'Pick a pattern and a tempo you can hold.',
          'Play it for 5 minutes. Hum, sing nonsense, or make up words.',
          'Log the session and write your progression in the note.',
        ],
        tool: { type: 'link', href: '#/rhythm', label: 'Open the strummer', text: 'Choose chords, a pattern and a tempo, and loop them.' },
        why: 'Most songs are just a chord loop plus a melody. Playing for minutes at a stretch builds stamina and makes the changes automatic.',
        tip: 'Record yourself on your phone. Hearing it back is the fastest way to notice rushed beats.',
      },
    ],
  },
  {
    id: 'u5', title: 'Next steps', blurb: 'More chords, a new time signature, and where to go from here.',
    lessons: [
      {
        id: 'morechords', title: 'Em, Dm, D and A', goal: 'Learn four new shapes and the chord families they belong to.',
        steps: [
          'Learn Em and Dm first. They complete the main chords in the key of C: C Dm Em F G Am.',
          'Then D and A. With G, D, Em and C you can play in the key of G.',
          'Use the one-minute drill for G↔Em and Dm↔G7.',
        ],
        tool: { type: 'chord', names: ['Em', 'Dm', 'D', 'A'] },
        why: 'Each key has its own family of chords that sound good together. Key of C: C Dm Em F G Am. Key of G: G Am Bm C D Em. Knowing the families lets you guess which chord comes next in a song.',
        tip: 'D is cramped for big fingers. Try fingers 2-3-4 instead of 1-2-3, or lay one finger flat across the three strings.',
      },
      {
        id: 'waltz', title: 'Three beats: waltz time', goal: 'Count and strum in 3/4.',
        steps: [
          'Count “ONE two three, ONE two three”, with the accent on one.',
          'Strum down, down-up, down-up: D · D U D U.',
          'Play C for two bars, G7 for two bars.',
        ],
        tool: { type: 'play', pattern: 'waltz3', bpm: 80, chords: ['C', 'G7'], barsPerChord: 2, strums: true },
        why: '3/4 time means three beats per bar. It gives the swaying feel of waltzes, many folk songs and lullabies.',
        tip: 'Exaggerate the “ONE” at first, so you always know where the bar starts.',
      },
      {
        id: 'whereto', title: 'Where to go next', goal: 'Pick your next goal.',
        steps: [
          'Fingerpicking: thumb on G and C, index on E, middle on A. Pluck the strings one at a time over a chord.',
          'Tabs: number-on-a-line notation for melodies. Easy to read once you know the strings.',
          'Barre chords: Bb is the gateway. It unlocks every chord shape moved up the neck.',
          'A real song: find an easy ukulele chord sheet for a song you love that uses chords you know.',
          'Keep logging: 15 minutes most days beats 2 hours once a week.',
        ],
        tool: { type: 'chord', names: ['Bb'] },
        why: 'Everything from here builds on what you already have: a steady beat, clean chord shapes, and the habit of practising slowly.',
        tip: 'Play with other people, even badly. Nothing improves your timing faster.',
      },
    ],
  },
];

export const ALL = UNITS.flatMap((u, ui) => u.lessons.map((l, li) => ({ ...l, unit: u, ui, li })));
export const byId = id => ALL.find(l => l.id === id);
