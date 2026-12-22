const interview = [
  {
    question: 'What were you doing at 23:46?',
    line: 'I was helping the coach at the west gate. We were carrying the skis back inside.',
    recording: 'west'
  },
  {
    question: 'Did you see anyone near the stands?',
    line: 'Yes! Someone in a silver jacket was walking towards the east gate. Look at the blue case!',
    recording: 'case'
  }
];

const evidence = {
  log: {
    title: 'The coach’s log',
    date: '31 DEC  /  WEST GATE',
    paragraphs: [
      'At 23:40, the last race finished. Maya usually checks tickets, but tonight she’s helping our ski team. The first time I met her, she was a shy girl who wanted to be a champion. Now she’s one of our most confident volunteers.',
      'At 23:45 we started moving the skis. The lift was too small for the longest pair, so we used the stairs. It took us four minutes to reach the store room. Maya was with me the whole time.',
      'When we got there, I noticed a message from the clock tower. The countdown had stopped a minute earlier.'
    ]
  },
  chat: {
    title: 'Volunteer chat',
    date: '31 DEC  /  TEAM CHANNEL',
    paragraphs: [
      '23:35 · Sam — I left my silver jacket in the changing room. It’s got a black stripe on the sleeve. Has anyone seen it?',
      '23:36 · Leo — Mine got wet during the race. Can I borrow yours? I’ve got a job at the tower.',
      '23:37 · Sam — Sure. It’s on the bench. Take the east gate. The route past the ice rink is shorter, but the path isn’t safe enough tonight.',
      '23:39 · Leo — Thanks! I’m wearing it now. I’ve got the new battery in the blue case. The old one is almost dead. If the clock stops, I can restart it.'
    ]
  }
};

const clues = [
  'Maya says she was with the coach at the west gate.',
  'Someone in silver carried a blue case towards the east gate.',
  'The coach confirms Maya was with him from 23:45 to 23:49.',
  'Sam lent his jacket to someone who had a job at the tower.'
];

// Each row contains the task, the options, the answer index and the explanation.
const rounds = [
  { title: 'Witness statement', source: 'interview', tasks: [
    ['Where was Maya at 23:46?', ['At the east gate', 'At the west gate', 'In the tower'], 1, 'She was helping the coach at the west gate.'],
    ['Which sport was the team practising?', ['Skating', 'Cycling', 'Skiing'], 2, 'Maya and the coach were carrying skis.']
  ]},
  { title: 'Security camera', source: 'camera', tasks: [
    ['What was the person in silver doing?', ['Walking past the stands', 'Talking to the coach', 'Putting on skis'], 0, 'The person was walking along the rows of seats.'],
    ['The person ___ a blue case when the camera caught them.', ['carries', 'was carrying', 'were carrying'], 1, 'Use was + verb-ing for one person in the middle of an action.'],
    ['What does “stands” mean in this clip?', ['Places to buy snacks', 'Things that hold cameras', 'Seats for spectators'], 2, 'Spectators sit in the stands to watch a sporting event.']
  ]},
  { title: 'Check the alibi', source: 'log', tasks: [
    ['How has Maya changed since the coach first met her?', ['She feels more confident.', 'She has become impatient.', 'She is less helpful.'], 0, 'She used to be shy. Now she is one of the most confident volunteers.'],
    ['Maya usually ___ tickets, but tonight she ___ the team.', ['is checking · helps', 'checks · is helping', 'check · is helping'], 1, 'Use the present simple for a routine and the present continuous for a temporary change.'],
    ['Why did they take the stairs?', ['The lift was broken.', 'The stairs were safer.', 'The longest skis didn’t fit.'], 2, 'The lift was too small for the longest pair.'],
    ['At 23:46, was it possible for Maya to be in the camera clip?', ['No. She was with the coach.', 'Yes. She left at 23:45.', 'Yes. It was after 23:49.'], 0, 'The coach and Maya were together for four minutes from 23:45.']
  ]},
  { title: 'Follow the jacket', source: 'chat', tasks: [
    ['Why did Leo need another jacket?', ['His was too big.', 'His was wet.', 'He lost his jacket.'], 1, 'His own jacket got wet during the race.'],
    ['Sam ___ his striped jacket on a bench.', ['leaves', 'was leave', 'left'], 2, 'Leave becomes left in the past simple.'],
    ['Which word describes the jacket sleeve?', ['Striped', 'Checked', 'Plain'], 0, 'It has a black stripe.'],
    ['Why did Sam suggest the longer route?', ['It was more exciting.', 'The shorter path was unsafe.', 'The east gate was closed.'], 1, 'The path past the rink wasn’t safe enough. Unsafe means not safe.'],
    ['Which sentence has the same meaning?', ['The east gate route is the shortest.', 'Both routes are equally long.', 'The rink route isn’t as long as the east gate route.'], 2, 'Sam said the route past the rink was shorter.']
  ]},
  { title: 'Your verdict', source: 'verdict', tasks: [
    ['Who was most likely carrying the case?', ['Leo', 'Maya', 'Sam'], 0, 'Leo borrowed the silver jacket and said he had the blue case.'],
    ['Why was that person going to the tower?', ['To hide the clock', 'To replace the battery', 'To meet the ski team'], 1, 'The old battery was almost dead. The new one was in the blue case.']
  ]}
];
const tasks = rounds.flatMap(round => round.tasks.map(([question, options, correct, reason], index) =>
  ({ question, options, correct, reason, title: round.title, source: round.source, index, size: round.tasks.length })
));

const caseCode = '724';
const radioMessage = 'Leo, it’s Maya! I’ve found the instructions. First, press the button with the last digit of the case code. Next, press the button with the smallest number. Finally, press the button just to the left of the first one you pressed. Hurry! It’s nearly midnight!';
const firstPuzzle = tasks.length;
tasks.push(
  {
    source: 'lock', title: 'The blue case', question: 'Can you open the case?',
    instruction: 'Watch the display. Enter only the numbers next to things you can wear, in the order you see them.',
    keys: '123456789', correct: caseCode, submit: 'Unlock case',
    reason: 'Gloves (7), a scarf (2) and a jacket (4) are all things you can wear.'
  },
  {
    source: 'power', title: 'The last signal', question: 'Can you restart the clock?',
    instruction: 'Leo has put the battery in. Listen to Maya and press three buttons in the right order.',
    keys: '1234', correct: '413', submit: 'Start clock',
    reason: 'The code ends in 4. The smallest number is 1. The button just to the left of 4 is 3.'
  }
);
