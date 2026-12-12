import { colors } from '@/theme/tokens';
import {
  BadgeId,
  CognitiveTrapId,
  CurriculumUnit,
  FocusArea,
  PathNode,
} from '@/types/models';

export interface CognitiveTrapMeta {
  id: CognitiveTrapId;
  label: string;
  shortHint: string;
  reframePrompt: string;
}

export const COGNITIVE_TRAPS: CognitiveTrapMeta[] = [
  {
    id: 'mind_reading',
    label: 'Mind Reading',
    shortHint: 'Assuming you know others are judging you negatively.',
    reframePrompt: 'What is another neutral reason they looked away or stayed quiet?',
  },
  {
    id: 'spotlight_effect',
    label: 'Spotlight Effect',
    shortHint: 'Feeling like everyone notices every tiny pause or blush.',
    reframePrompt: 'How much of someone else’s slight awkwardness do you remember an hour later?',
  },
  {
    id: 'catastrophizing',
    label: 'Catastrophizing',
    shortHint: 'Jumping straight to the worst-case social disaster.',
    reframePrompt: 'Even if it feels slightly awkward, what is the realistic outcome 10 minutes later?',
  },
  {
    id: 'fortune_telling',
    label: 'Fortune Telling',
    shortHint: 'Treating a nervous prediction as a guaranteed fact.',
    reframePrompt: 'What if you treat this as an experiment instead of a verdict?',
  },
  {
    id: 'all_or_nothing',
    label: 'All-or-Nothing',
    shortHint: 'Thinking anything less than smooth perfection is a failure.',
    reframePrompt: 'Does a warm, slightly imperfect interaction still count as a win?',
  },
  {
    id: 'emotional_reasoning',
    label: 'Feeling = Fact',
    shortHint: 'Assuming "I feel anxious, so I must look weird or incompetent."',
    reframePrompt: 'Can your heart beat fast on the inside while you still come across kindly?',
  },
];

export interface BadgeMeta {
  id: BadgeId;
  title: string;
  description: string;
  icon: string;
}

export const BADGE_CATALOG: BadgeMeta[] = [
  {
    id: 'first_step',
    title: 'First Brave Step',
    description: 'Completed your very first lesson or mission on the path.',
    icon: 'footprints',
  },
  {
    id: 'shield_dropper',
    title: 'Shield Dropper',
    description: 'Completed a Field Mission while intentionally dropping a safety behavior.',
    icon: 'shield-off',
  },
  {
    id: 'prediction_tester',
    title: 'Reality Tester',
    description: 'Logged 3 real-world Expectancy Violation experiments.',
    icon: 'sparkles',
  },
  {
    id: 'steady_streak_3',
    title: 'Warm Momentum',
    description: 'Kept a 3-day compassionate streak going.',
    icon: 'flame',
  },
  {
    id: 'steady_streak_7',
    title: 'Steady Rhythm',
    description: 'Reached a 7-day streak (with or without Streak Shields).',
    icon: 'sun',
  },
  {
    id: 'calm_navigator',
    title: 'Calm Navigator',
    description: 'Used the 60-Second Calm & Outward Reset.',
    icon: 'wind',
  },
  {
    id: 'thought_alchemist',
    title: 'Thought Reframer',
    description: 'Reframed an anxious prediction in the Quick Thought Reframer.',
    icon: 'brain',
  },
  {
    id: 'loop_closer',
    title: 'Loop Closer',
    description: 'Closed a post-event rumination loop with kindness.',
    icon: 'check-circle',
  },
  {
    id: 'unit_1_complete',
    title: 'Loop Breaker',
    description: 'Completed all 5 nodes of Unit 1: Understanding the Loop.',
    icon: 'award',
  },
  {
    id: 'brave_ten',
    title: 'Ten Brave Reps',
    description: 'Completed 10 nodes along the Socialize Me path.',
    icon: 'trophy',
  },
];

export interface FearLadderTemplate {
  id: string;
  title: string;
  description: string;
  focusArea: FocusArea;
  targetSuds: number;
}

export const FEAR_LADDER_TEMPLATES: FearLadderTemplate[] = [
  // Everyday Public
  {
    id: 'tpl-public-1',
    title: 'Make brief eye contact & smile at a cashier',
    description: 'Look up, offer a relaxed smile, and say "Thanks, have a good one."',
    focusArea: 'everyday_public',
    targetSuds: 20,
  },
  {
    id: 'tpl-public-2',
    title: 'Wait 2 minutes in line without checking your phone',
    description: 'Keep your phone in your pocket and notice 3 details in the room.',
    focusArea: 'everyday_public',
    targetSuds: 35,
  },
  {
    id: 'tpl-public-3',
    title: 'Order a drink or snack without rehearsing',
    description: 'Step up and ask a simple question like "What do you recommend?"',
    focusArea: 'everyday_public',
    targetSuds: 50,
  },
  // Small Talk
  {
    id: 'tpl-smalltalk-1',
    title: 'Say a warm "hi" to a neighbor or coworker',
    description: 'Offer a quick greeting without rushing past.',
    focusArea: 'small_talk',
    targetSuds: 25,
  },
  {
    id: 'tpl-smalltalk-2',
    title: 'Give one genuine, low-key compliment',
    description: 'Notice something specific (a jacket, playlist, coffee mug) and mention it.',
    focusArea: 'small_talk',
    targetSuds: 45,
  },
  {
    id: 'tpl-smalltalk-3',
    title: 'Hold a 2-minute curiosity chat',
    description: 'Ask one open follow-up question and focus on their answer.',
    focusArea: 'small_talk',
    targetSuds: 60,
  },
  // Making Friends
  {
    id: 'tpl-friends-1',
    title: 'Send a low-pressure check-in text',
    description: 'Message someone you like: "Hey, thought of you today — how’s your week?"',
    focusArea: 'making_friends',
    targetSuds: 30,
  },
  {
    id: 'tpl-friends-2',
    title: 'Share a brief personal opinion or story',
    description: 'Add a 2-sentence detail about your own week instead of only asking questions.',
    focusArea: 'making_friends',
    targetSuds: 55,
  },
  {
    id: 'tpl-friends-3',
    title: 'Invite someone to grab coffee or a walk',
    description: 'Propose a concrete, casual hangout with an easy out.',
    focusArea: 'making_friends',
    targetSuds: 75,
  },
  // Work & School
  {
    id: 'tpl-work-1',
    title: 'Say hello first on a call or in a meeting',
    description: 'Unmute or greet the room as people arrive.',
    focusArea: 'work_school',
    targetSuds: 35,
  },
  {
    id: 'tpl-work-2',
    title: 'Ask one clarifying question in a group',
    description: 'Ask a genuine question without apologizing first.',
    focusArea: 'work_school',
    targetSuds: 60,
  },
  {
    id: 'tpl-work-3',
    title: 'Share an idea or update out loud',
    description: 'Speak for 30 seconds in a team, class, or study group.',
    focusArea: 'work_school',
    targetSuds: 75,
  },
  // Assertiveness
  {
    id: 'tpl-assert-1',
    title: 'Politely ask for a small adjustment',
    description: 'Example: ask for extra napkins, a quieter table, or a receipt.',
    focusArea: 'assertiveness',
    targetSuds: 40,
  },
  {
    id: 'tpl-assert-2',
    title: 'State your preference clearly',
    description: 'When asked where to eat or what time works, share your real preference.',
    focusArea: 'assertiveness',
    targetSuds: 55,
  },
  {
    id: 'tpl-assert-3',
    title: 'Set a calm, kind boundary',
    description: 'Say "I can’t make it this time, thanks for asking" without over-explaining.',
    focusArea: 'assertiveness',
    targetSuds: 70,
  },
];

export const CURRICULUM_UNITS: CurriculumUnit[] = [
  // =========================================================================
  // UNIT 1: UNDERSTANDING THE LOOP (SUDS 10–30)
  // =========================================================================
  {
    id: 'unit-1',
    order: 1,
    title: 'Understanding the Loop',
    subtitle: 'See how social anxiety works — and start with tiny, kind reps.',
    sudsRange: [10, 30],
    accentColor: colors.emerald,
    lipColor: colors.emeraldLip,
    softColor: colors.emeraldSoft,
    nodes: [
      {
        id: 'u1-n1',
        unitId: 'unit-1',
        orderInUnit: 1,
        globalOrder: 1,
        kind: 'lesson',
        title: 'How the Loop Works',
        subtitle: 'Psychoeducation • Meet the 3 anxiety habits',
        estimatedMinutes: 2,
        xpReward: 20,
        sudsRange: [10, 20],
        focusAreas: ['everyday_public', 'small_talk', 'making_friends', 'work_school', 'assertiveness'],
        lessonCards: [
          {
            type: 'concept',
            title: 'Your alarm system is just trying to protect you',
            body: 'Social anxiety is not a character flaw — it is an overprotective social alarm. When your brain predicts judgment, it pulls your attention inward, urges you to hide behind safety habits, and replays moments afterward.',
            takeaway: 'We do not force anxiety to vanish first — we teach your brain through gentle, real-world evidence.',
            pipMood: 'encouraging',
          },
          {
            type: 'quiz',
            prompt: 'According to CBT (Clark & Wells), which 3 habits accidentally keep social anxiety strong?',
            options: [
              'Safety behaviors, self-focused attention, and post-event replay',
              'Being introverted, liking quiet mornings, and drinking tea',
              'Feeling nervous before a big presentation',
            ],
            correctIndex: 0,
            explanation: 'Feeling nervous is normal! It is the 3 maintaining habits — hiding behind safety shields, monitoring yourself, and replaying events — that keep the alarm stuck on high.',
          },
          {
            type: 'reflection',
            prompt: 'Which of those 3 habits shows up most for you lately?',
            placeholder: 'e.g., Replaying conversations at night, or rehearsing sentences...',
            exampleHint: 'Noticing the pattern is already step one out of it.',
          },
        ],
      },
      {
        id: 'u1-n2',
        unitId: 'unit-1',
        orderInUnit: 2,
        globalOrder: 2,
        kind: 'mission',
        title: 'The Warm Glance',
        subtitle: 'Field Mission • Low-stakes eye contact & smile',
        estimatedMinutes: 3,
        xpReward: 35,
        sudsRange: [15, 25],
        focusAreas: ['everyday_public', 'small_talk'],
        missionPrompt:
          'During an everyday moment (cashier, barista, passerby, or coworker), make brief eye contact for 1–2 seconds and offer a soft, relaxed smile.',
        missionTips: [
          'Keep your shoulders dropped — it does not have to be a big grin.',
          'Notice their face or surroundings instead of grading how you look.',
        ],
        suggestedSafetyBehaviors: [
          'Staring down at my phone',
          'Looking away before they see me',
          'Rushing away immediately',
        ],
        smallerStep: {
          title: 'Soft glance from a distance',
          description: 'Make brief eye contact with one person in a public space and offer a tiny nod.',
          suggestedSuds: 15,
        },
      },
      {
        id: 'u1-n3',
        unitId: 'unit-1',
        orderInUnit: 3,
        globalOrder: 3,
        kind: 'drill',
        title: 'Thought Trap Spotter',
        subtitle: 'CBT Drill • Catch mind-reading in 90 seconds',
        estimatedMinutes: 2,
        xpReward: 25,
        sudsRange: [10, 20],
        focusAreas: ['everyday_public', 'small_talk', 'work_school'],
        lessonCards: [
          {
            type: 'concept',
            title: 'A prediction is a guess, not a fact',
            body: 'Before a social moment, our brain often whispers a story like "They will think I am awkward." CBT invites you to label that as a testable hypothesis rather than truth.',
            takeaway: 'Name the trap, then test it gently in the real world.',
            pipMood: 'curious',
          },
          {
            type: 'quiz',
            prompt: 'Someone gives you a short reply and looks tired. You think: "They definitely find me annoying." Which trap is this?',
            options: ['Mind Reading', 'Gratitude', 'Active Listening'],
            correctIndex: 0,
            explanation: 'That is Mind Reading — filling in someone else’s inner thoughts without evidence. Most short replies are about their own busy day.',
          },
          {
            type: 'quiz',
            prompt: 'You stumble over one word and think: "Everyone noticed and is judging me." Which trap is this?',
            options: ['Spotlight Effect', 'Clear Boundaries', 'Reality Testing'],
            correctIndex: 0,
            explanation: 'The Spotlight Effect tricks us into feeling like we are on a stage, when most people are busy thinking about their own day.',
          },
        ],
      },
      {
        id: 'u1-n4',
        unitId: 'unit-1',
        orderInUnit: 4,
        globalOrder: 4,
        kind: 'mission',
        title: 'Low-Stakes Hello',
        subtitle: 'Field Mission • Offer a simple greeting out loud',
        estimatedMinutes: 3,
        xpReward: 35,
        sudsRange: [20, 30],
        focusAreas: ['everyday_public', 'small_talk'],
        missionPrompt:
          'Say a clear, friendly "Hi" or "Good morning" to a cashier, neighbor, security guard, or classmate — loud enough to be heard without mumbling.',
        missionTips: [
          'Speak at a comfortable everyday volume — no need to sound overly cheerful.',
          'Even if they barely reply, your goal was saying hello, not controlling their mood.',
        ],
        suggestedSafetyBehaviors: [
          'Whispering or mumbling',
          'Waiting for them to speak first',
          'Rehearsing "hi" ten times in my head',
        ],
        smallerStep: {
          title: 'Warm "Thanks!" at checkout',
          description: 'Say a clear "Thank you, have a good one" when finishing an errand.',
          suggestedSuds: 20,
        },
      },
      {
        id: 'u1-n5',
        unitId: 'unit-1',
        orderInUnit: 5,
        globalOrder: 5,
        kind: 'boss',
        title: 'Friendly Micro-Chat',
        subtitle: 'Unit 1 Boss • Greeting + one tiny comment',
        estimatedMinutes: 5,
        xpReward: 55,
        sudsRange: [25, 35],
        focusAreas: ['everyday_public', 'small_talk', 'making_friends'],
        missionPrompt:
          'Pair a greeting with one tiny observational comment — like "Busy day today?" or "That smells great" — and stay present for their reply.',
        missionTips: [
          'Keep it to 15–30 seconds. Short and warm is a complete success.',
          'Afterward, log what actually happened compared to what you feared.',
        ],
        suggestedSafetyBehaviors: [
          'Planning an immediate escape line',
          'Scanning my own voice for nervousness',
          'Cutting the interaction off abruptly',
        ],
        smallerStep: {
          title: 'Greeting + "How’s your day going?"',
          description: 'Ask a cashier or coworker "How’s your day going?" and listen to their answer.',
          suggestedSuds: 25,
        },
      },
    ],
  },

  // =========================================================================
  // UNIT 2: DROPPING SAFETY SHIELDS (SUDS 25–45)
  // =========================================================================
  {
    id: 'unit-2',
    order: 2,
    title: 'Dropping Safety Shields',
    subtitle: 'Discover that you are safe even without hidden crutches.',
    sudsRange: [25, 45],
    accentColor: colors.amber,
    lipColor: colors.amberLip,
    softColor: colors.amberSoft,
    nodes: [
      {
        id: 'u2-n1',
        unitId: 'unit-2',
        orderInUnit: 1,
        globalOrder: 6,
        kind: 'lesson',
        title: 'Why Safety Shields Backfire',
        subtitle: 'CBT Lesson • The hidden cost of subtle crutches',
        estimatedMinutes: 2,
        xpReward: 20,
        sudsRange: [20, 30],
        focusAreas: ['everyday_public', 'small_talk', 'work_school'],
        lessonCards: [
          {
            type: 'concept',
            title: 'Shields feel helpful, but they block learning',
            body: 'Safety behaviors are subtle habits like scrolling your phone in line, rehearsing every sentence, or avoiding eye contact. When things go okay, your brain credits the shield ("I only survived because I stayed on my phone") instead of you.',
            takeaway: 'Dropping just ONE shield lets your brain learn: "I can handle this as myself."',
            pipMood: 'calm',
          },
          {
            type: 'quiz',
            prompt: 'Why does CBT ask you to drop one safety behavior during a mission?',
            options: [
              'So your brain sees that things go okay without the crutch',
              'Because using your phone is always bad',
              'To make the mission as uncomfortable as possible',
            ],
            correctIndex: 0,
            explanation: 'Dropping one shield gives you clean evidence that you are capable without hiding.',
          },
        ],
      },
      {
        id: 'u2-n2',
        unitId: 'unit-2',
        orderInUnit: 2,
        globalOrder: 7,
        kind: 'drill',
        title: 'Personal Safety Shield Audit',
        subtitle: 'Interactive Audit • Spot your go-to shields',
        estimatedMinutes: 2,
        xpReward: 25,
        sudsRange: [20, 30],
        focusAreas: ['everyday_public', 'small_talk', 'making_friends', 'work_school', 'assertiveness'],
        lessonCards: [
          {
            type: 'audit',
            prompt: 'Which safety shields do you reach for most often?',
            helperText: 'Pick 1–3 with zero judgment. Knowing them makes them easier to gently set down.',
            choices: [
              'Looking at my phone so I look busy',
              'Rehearsing exact sentences in my head',
              'Over-apologizing or softening everything',
              'Avoiding eye contact',
              'Talking super fast to finish quickly',
              'Staying at the edge of the room',
            ],
            minSelect: 1,
          },
          {
            type: 'concept',
            title: 'You only need to drop one at a time',
            body: 'Think of safety shields like training wheels you no longer need. Next time you do a mission, pick just one shield to leave in your pocket and watch what happens.',
            takeaway: 'Courage is not zero anxiety — it is showing up without your usual armor.',
            pipMood: 'proud',
          },
        ],
      },
      {
        id: 'u2-n3',
        unitId: 'unit-2',
        orderInUnit: 3,
        globalOrder: 8,
        kind: 'mission',
        title: 'Phone-Free 2 Minutes',
        subtitle: 'Field Mission • Be present in a public space',
        estimatedMinutes: 3,
        xpReward: 40,
        sudsRange: [30, 40],
        focusAreas: ['everyday_public'],
        missionPrompt:
          'Wait in a line, cafe, lobby, or transit stop for 2 full minutes with your phone tucked away. Let your gaze rest gently on the room around you.',
        missionTips: [
          'If your hand reaches for your phone, smile at the habit and rest your hands comfortably.',
          'Notice 3 colors, 2 sounds, and 1 interesting detail in the environment.',
        ],
        suggestedSafetyBehaviors: [
          'Fake-scrolling my phone',
          'Wearing headphones with nothing playing',
          'Staring rigidly at the floor',
        ],
        smallerStep: {
          title: 'Phone-Free 60 Seconds',
          description: 'Keep your phone pocketed for 1 full minute while waiting in public.',
          suggestedSuds: 25,
        },
      },
      {
        id: 'u2-n4',
        unitId: 'unit-2',
        orderInUnit: 4,
        globalOrder: 9,
        kind: 'mission',
        title: 'Ask a Simple Question',
        subtitle: 'Field Mission • Ask for info without apologizing',
        estimatedMinutes: 4,
        xpReward: 40,
        sudsRange: [30, 45],
        focusAreas: ['everyday_public', 'assertiveness'],
        missionPrompt:
          'Ask a store worker, barista, or passerby a simple question (where an item is, what they recommend, or the time) without starting with "Sorry to bother you."',
        missionTips: [
          'Try opening with "Hi, quick question — ..." instead of apologizing.',
          'Notice how normal and helpful most people are.',
        ],
        suggestedSafetyBehaviors: [
          'Starting with "Sorry to bother you"',
          'Rehearsing the sentence word-for-word',
          'Walking around for 10 minutes instead of asking',
        ],
        smallerStep: {
          title: 'Ask at a checkout counter',
          description: 'Ask a cashier a simple question like "Do you have a small bag?" or "Is this on tap?"',
          suggestedSuds: 30,
        },
      },
      {
        id: 'u2-n5',
        unitId: 'unit-2',
        orderInUnit: 5,
        globalOrder: 10,
        kind: 'boss',
        title: 'The Unscripted Order',
        subtitle: 'Unit 2 Boss • Order without rehearsing first',
        estimatedMinutes: 5,
        xpReward: 60,
        sudsRange: [35, 45],
        focusAreas: ['everyday_public', 'small_talk'],
        missionPrompt:
          'Order a coffee, meal, or snack without rehearsing your lines beforehand, and include one natural follow-up ("What’s good today?" or "How’s your shift going?").',
        missionTips: [
          'Let your words come out naturally — a tiny stumble is totally human.',
          'Keep your attention on the other person rather than your own voice.',
        ],
        suggestedSafetyBehaviors: [
          'Rehearsing my order in line',
          'Ordering via app to avoid speaking',
          'Speaking super fast to get it over with',
        ],
        smallerStep: {
          title: 'Order in person with zero rehearsal',
          description: 'Order your usual item in person without practicing it silently first.',
          suggestedSuds: 30,
        },
      },
    ],
  },

  // =========================================================================
  // UNIT 3: SHIFTING THE SPOTLIGHT OUTWARD (SUDS 35–55)
  // =========================================================================
  {
    id: 'unit-3',
    order: 3,
    title: 'Shifting the Spotlight Outward',
    subtitle: 'Step off the imaginary stage and get curious about others.',
    sudsRange: [35, 55],
    accentColor: colors.tealBlue,
    lipColor: colors.tealBlueLip,
    softColor: colors.tealBlueSoft,
    nodes: [
      {
        id: 'u3-n1',
        unitId: 'unit-3',
        orderInUnit: 1,
        globalOrder: 11,
        kind: 'lesson',
        title: 'The Spotlight Effect',
        subtitle: 'CBT Lesson • Why nobody watches as closely as you think',
        estimatedMinutes: 2,
        xpReward: 20,
        sudsRange: [25, 35],
        focusAreas: ['everyday_public', 'small_talk', 'work_school'],
        lessonCards: [
          {
            type: 'concept',
            title: 'Turn the camera from selfie mode to world mode',
            body: 'When anxiety spikes, attention zooms inward onto your heart rate, blushing, or word choice. Ironically, self-monitoring makes conversations feel harder because you have less bandwidth to actually listen.',
            takeaway: 'Curiosity about the other person is the natural antidote to self-consciousness.',
            pipMood: 'curious',
          },
          {
            type: 'quiz',
            prompt: 'When you notice yourself thinking "Do I look nervous right now?", what is the most helpful move?',
            options: [
              'Shift attention outward: notice the other person’s words, tone, or the room',
              'Monitor your face even closer to make sure you look calm',
              'Leave immediately so nobody sees you',
            ],
            correctIndex: 0,
            explanation: 'Turning the spotlight outward frees up your brain to engage naturally and turns down internal alarm volume.',
          },
        ],
      },
      {
        id: 'u3-n2',
        unitId: 'unit-3',
        orderInUnit: 2,
        globalOrder: 12,
        kind: 'drill',
        title: 'Outward Focus Lab',
        subtitle: 'Attention Drill • Practice 3-2-1 outward anchors',
        estimatedMinutes: 2,
        xpReward: 25,
        sudsRange: [25, 35],
        focusAreas: ['everyday_public', 'small_talk'],
        lessonCards: [
          {
            type: 'concept',
            title: 'The 3-2-1 Outward Anchor',
            body: 'Right before or during a chat, quietly spot 3 visual details in the room, 2 ambient sounds, and 1 thing you are genuinely curious about in the other person.',
            takeaway: 'Outward anchors pull you out of your head in under 15 seconds.',
            pipMood: 'calm',
          },
          {
            type: 'reflection',
            prompt: 'What is one easy curiosity question you actually like asking people?',
            placeholder: 'e.g., "Any fun plans for the weekend?" or "How did you get into that?"',
            exampleHint: 'Having 1–2 genuine questions in your pocket makes outward focus effortless.',
          },
        ],
      },
      {
        id: 'u3-n3',
        unitId: 'unit-3',
        orderInUnit: 3,
        globalOrder: 13,
        kind: 'mission',
        title: 'Genuine Micro-Compliment',
        subtitle: 'Field Mission • Share one specific, honest compliment',
        estimatedMinutes: 4,
        xpReward: 45,
        sudsRange: [40, 50],
        focusAreas: ['everyday_public', 'small_talk', 'making_friends'],
        missionPrompt:
          'Give someone a brief, genuine compliment about something specific — their jacket, dog, coffee order, helpfulness, or presentation.',
        missionTips: [
          'Specific compliments ("Cool sneakers!") feel natural and easy to receive.',
          'Watch their reaction — you might brighten their whole afternoon.',
        ],
        suggestedSafetyBehaviors: [
          'Talking myself out of saying it',
          'Looking away as I say it',
          'Adding "sorry, that’s random" right after',
        ],
        smallerStep: {
          title: 'Thank someone specifically',
          description: 'Tell someone "I really appreciate how helpful you were" with eye contact.',
          suggestedSuds: 35,
        },
      },
      {
        id: 'u3-n4',
        unitId: 'unit-3',
        orderInUnit: 4,
        globalOrder: 14,
        kind: 'mission',
        title: 'The Small Talk Bridge',
        subtitle: 'Field Mission • Ask one open follow-up question',
        estimatedMinutes: 5,
        xpReward: 45,
        sudsRange: [40, 55],
        focusAreas: ['small_talk', 'making_friends', 'work_school'],
        missionPrompt:
          'In a brief chat with a coworker, classmate, or acquaintance, pick one thread from what they said and ask an open follow-up ("How was that?" or "What did you like about it?").',
        missionTips: [
          'You do not need to be entertaining — being genuinely interested is magnetic.',
          'Let yourself listen instead of planning your next line.',
        ],
        suggestedSafetyBehaviors: [
          'Planning my next sentence while they talk',
          'Ending the chat after one-word answers',
          'Checking my phone mid-conversation',
        ],
        smallerStep: {
          title: 'Echo + short follow-up',
          description: 'Reflect one word they mention ("Oh nice, you went hiking — where did you go?").',
          suggestedSuds: 38,
        },
      },
      {
        id: 'u3-n5',
        unitId: 'unit-3',
        orderInUnit: 5,
        globalOrder: 15,
        kind: 'boss',
        title: '2-Minute Curiosity Chat',
        subtitle: 'Unit 3 Boss • Stay outward-focused for 2 minutes',
        estimatedMinutes: 6,
        xpReward: 65,
        sudsRange: [45, 55],
        focusAreas: ['small_talk', 'making_friends', 'work_school'],
        missionPrompt:
          'Start or stay in a casual 2-minute conversation while intentionally keeping the spotlight on the other person — noticing their expression, tone, and story.',
        missionTips: [
          'If your attention drifts inward, gently notice one detail about them and return.',
          'Celebrate staying present for 2 minutes regardless of how smooth it felt.',
        ],
        suggestedSafetyBehaviors: [
          'Monitoring whether I sound boring',
          'Rushing to exit as soon as there is a pause',
          'Over-talking to fill every second',
        ],
        smallerStep: {
          title: '1-Minute Curiosity Chat',
          description: 'Hold a relaxed 60-second chat with someone you see regularly.',
          suggestedSuds: 42,
        },
      },
    ],
  },

  // =========================================================================
  // UNIT 4: RETHINKING AWKWARDNESS & REJECTION (SUDS 45–65)
  // =========================================================================
  {
    id: 'unit-4',
    order: 4,
    title: 'Rethinking Awkwardness & Rejection',
    subtitle: 'Test scary predictions and discover awkwardness is survivable.',
    sudsRange: [45, 65],
    accentColor: colors.lavender,
    lipColor: colors.lavenderLip,
    softColor: colors.lavenderSoft,
    nodes: [
      {
        id: 'u4-n1',
        unitId: 'unit-4',
        orderInUnit: 1,
        globalOrder: 16,
        kind: 'lesson',
        title: 'Expectancy Violation',
        subtitle: 'Inhibitory Learning • Why surprise rewires fear',
        estimatedMinutes: 2,
        xpReward: 25,
        sudsRange: [35, 45],
        focusAreas: ['small_talk', 'making_friends', 'assertiveness'],
        lessonCards: [
          {
            type: 'concept',
            title: 'Your brain learns fastest from surprise',
            body: 'Research by Craske et al. shows that lasting confidence comes when you test a specific feared prediction ("If I pause for 3 seconds, they will think I am weird") and discover the catastrophe did not happen — or that you handled it fine.',
            takeaway: 'Even if anxiety stays high during a mission, proving your prediction wrong rewires fear.',
            pipMood: 'curious',
          },
          {
            type: 'quiz',
            prompt: 'You did a brave mission and felt 70/100 anxious the whole time, yet nobody rejected you. Was it a success?',
            options: [
              'Yes! Showing up while anxious and testing the prediction is peak learning',
              'No, it only counts if anxiety drops below 20',
              'Only if the conversation lasted 30 minutes',
            ],
            correctIndex: 0,
            explanation: 'Courage under anxiety is actually stronger inhibitory learning than feeling calm the whole time.',
          },
        ],
      },
      {
        id: 'u4-n2',
        unitId: 'unit-4',
        orderInUnit: 2,
        globalOrder: 17,
        kind: 'drill',
        title: 'Reframe the Catastrophe',
        subtitle: 'CBT Drill • Shrink worst-case social stories',
        estimatedMinutes: 3,
        xpReward: 25,
        sudsRange: [35, 45],
        focusAreas: ['small_talk', 'making_friends', 'work_school', 'assertiveness'],
        lessonCards: [
          {
            type: 'quiz',
            prompt: 'You text an acquaintance to hang out and they do not reply for a day. Which thought is most balanced?',
            options: [
              'People get busy; a slow reply is not a verdict on our friendship',
              'They are definitely upset with me',
              'I should never text first again',
            ],
            correctIndex: 0,
            explanation: 'Balanced thoughts hold uncertainty gently instead of assuming the harshest story.',
          },
          {
            type: 'reflection',
            prompt: 'Write one awkward moment you fear — and how you would still be okay 10 minutes afterward.',
            placeholder: 'e.g., Running out of things to say -> We smile, wrap up, and move on.',
            exampleHint: 'Most "disasters" are just 5-second blips that everyone forgets by dinner.',
          },
        ],
      },
      {
        id: 'u4-n3',
        unitId: 'unit-4',
        orderInUnit: 3,
        globalOrder: 18,
        kind: 'mission',
        title: 'The Tiny Pause',
        subtitle: 'Field Mission • Allow a 3-second natural silence',
        estimatedMinutes: 4,
        xpReward: 50,
        sudsRange: [45, 55],
        focusAreas: ['small_talk', 'making_friends', 'work_school'],
        missionPrompt:
          'During a conversation, let a brief 2–3 second natural pause happen without rushing to fill it or apologizing. Take one calm breath and stay relaxed.',
        missionTips: [
          'Pauses make you seem grounded and thoughtful, not awkward.',
          'Often the other person happily picks up the thread!',
        ],
        suggestedSafetyBehaviors: [
          'Rambling to eliminate every silence',
          'Filling pauses with nervous laughter',
          'Looking down at my phone when it goes quiet',
        ],
        smallerStep: {
          title: 'Take one slow breath before replying',
          description: 'Pause for just 1–2 seconds before answering a question in conversation.',
          suggestedSuds: 40,
        },
      },
      {
        id: 'u4-n4',
        unitId: 'unit-4',
        orderInUnit: 4,
        globalOrder: 19,
        kind: 'mission',
        title: 'Reach Out First',
        subtitle: 'Field Mission • Initiate a message or hello',
        estimatedMinutes: 4,
        xpReward: 50,
        sudsRange: [50, 60],
        focusAreas: ['making_friends', 'small_talk'],
        missionPrompt:
          'Send a warm, low-pressure message to a friend, acquaintance, or group chat you have been hesitating to text — without rewriting it 10 times.',
        missionTips: [
          'Write it once, read it once, hit send.',
          'Notice how relieved people usually feel when someone else reaches out first.',
        ],
        suggestedSafetyBehaviors: [
          'Drafting and deleting for 20 minutes',
          'Waiting for them to text first',
          'Over-explaining why I texted',
        ],
        smallerStep: {
          title: 'Send a quick reaction + 1 line',
          description: 'Reply to someone’s story, photo, or message with one warm sentence.',
          suggestedSuds: 40,
        },
      },
      {
        id: 'u4-n5',
        unitId: 'unit-4',
        orderInUnit: 5,
        globalOrder: 20,
        kind: 'boss',
        title: 'Gentle Rejection Experiment',
        subtitle: 'Unit 4 Boss • Make a small request where "no" is okay',
        estimatedMinutes: 6,
        xpReward: 70,
        sudsRange: [55, 65],
        focusAreas: ['everyday_public', 'assertiveness'],
        missionPrompt:
          'Make a polite, reasonable request where the answer could easily be "no" — like asking for a sample, a table change, a discount, or a quick favor — and notice that either answer is completely survivable.',
        missionTips: [
          'Whether they say yes or no, you win the experiment by asking kindly.',
          'A polite "no" is information, not rejection of you as a person.',
        ],
        suggestedSafetyBehaviors: [
          'Prefacing with "You can totally say no, sorry!"',
          'Settling for what I did not want',
          'Leaving immediately if they hesitate',
        ],
        smallerStep: {
          title: 'Ask for a tiny customization',
          description: 'Politely ask for a small tweak (light ice, sauce on the side, or a different seat).',
          suggestedSuds: 45,
        },
      },
    ],
  },

  // =========================================================================
  // UNIT 5: SPEAKING UP & TAKING SPACE (SUDS 55–75)
  // =========================================================================
  {
    id: 'unit-5',
    order: 5,
    title: 'Speaking Up & Taking Space',
    subtitle: 'Your voice, opinions, and boundaries belong in the room.',
    sudsRange: [55, 75],
    accentColor: colors.gold,
    lipColor: colors.goldLip,
    softColor: colors.goldSoft,
    nodes: [
      {
        id: 'u5-n1',
        unitId: 'unit-5',
        orderInUnit: 1,
        globalOrder: 21,
        kind: 'lesson',
        title: 'Kind Assertiveness',
        subtitle: 'CBT Lesson • Clear & warm beats passive or pushy',
        estimatedMinutes: 2,
        xpReward: 25,
        sudsRange: [45, 55],
        focusAreas: ['assertiveness', 'work_school'],
        lessonCards: [
          {
            type: 'concept',
            title: 'Assertiveness is respect for both people',
            body: 'Many people with social anxiety fear that speaking up sounds rude. In reality, clear and warm communication ("I’d prefer X" or "I can’t this week") makes things easier for everyone.',
            takeaway: 'You are allowed to take up space without apologizing for existing.',
            pipMood: 'encouraging',
          },
          {
            type: 'quiz',
            prompt: 'Which response is the clearest example of kind assertiveness?',
            options: [
              '"Thanks for thinking of me! I’m recharging tonight, so I’ll pass this time."',
              '"I guess I can come even though I’m exhausted..."',
              'Ignoring the text completely out of guilt',
            ],
            correctIndex: 0,
            explanation: 'Warm, brief, and honest — no guilt spiral and no over-explaining needed.',
          },
        ],
      },
      {
        id: 'u5-n2',
        unitId: 'unit-5',
        orderInUnit: 2,
        globalOrder: 22,
        kind: 'drill',
        title: 'Calm Boundary Builder',
        subtitle: 'Script Drill • Practice one-sentence boundaries',
        estimatedMinutes: 2,
        xpReward: 25,
        sudsRange: [45, 55],
        focusAreas: ['assertiveness', 'making_friends', 'work_school'],
        lessonCards: [
          {
            type: 'concept',
            title: 'Skip the 5-minute excuse',
            body: 'When setting a boundary, a short, warm sentence lands better than a long apology. Try: Appreciation + Clear Answer.',
            takeaway: 'Short, kind boundaries build trust.',
            pipMood: 'calm',
          },
          {
            type: 'reflection',
            prompt: 'Draft one short boundary you might use this week (at work, school, or with friends).',
            placeholder: 'e.g., "I’d love to help, but my plate is full until Thursday."',
            exampleHint: 'Keep it under 15 words — clear and kind.',
          },
        ],
      },
      {
        id: 'u5-n3',
        unitId: 'unit-5',
        orderInUnit: 3,
        globalOrder: 23,
        kind: 'mission',
        title: 'Share Your Honest Take',
        subtitle: 'Field Mission • Voice a real preference or opinion',
        estimatedMinutes: 5,
        xpReward: 55,
        sudsRange: [55, 65],
        focusAreas: ['assertiveness', 'small_talk', 'making_friends', 'work_school'],
        missionPrompt:
          'When someone asks what you think (a movie, restaurant, plan, or idea), share your genuine opinion instead of defaulting to "Whatever you want."',
        missionTips: [
          'It can be simple: "Honestly, I’m in the mood for tacos today."',
          'Friendly disagreement is healthy — people respect authenticity.',
        ],
        suggestedSafetyBehaviors: [
          'Saying "I don’t mind, up to you"',
          'Immediately backing down if someone pauses',
          'Over-softening with "This is probably dumb, but..."',
        ],
        smallerStep: {
          title: 'Pick between two options',
          description: 'When offered two choices, pick the one you genuinely prefer.',
          suggestedSuds: 45,
        },
      },
      {
        id: 'u5-n4',
        unitId: 'unit-5',
        orderInUnit: 4,
        globalOrder: 24,
        kind: 'mission',
        title: 'The Phone Call',
        subtitle: 'Field Mission • Make a real voice call you’ve put off',
        estimatedMinutes: 5,
        xpReward: 55,
        sudsRange: [55, 70],
        focusAreas: ['everyday_public', 'assertiveness', 'work_school'],
        missionPrompt:
          'Make a brief phone call you would normally avoid (booking an appointment, calling a store, or checking in with someone) using just 2–3 bullet notes instead of a word-for-word script.',
        missionTips: [
          'Stand up or walk slowly while talking — it helps your voice feel steady.',
          'Dial before you overthink it: 3-2-1-call.',
        ],
        suggestedSafetyBehaviors: [
          'Writing out a full word-for-word script',
          'Procrastinating for days to avoid calling',
          'Hanging up if it goes to voicemail',
        ],
        smallerStep: {
          title: 'Call a business for store hours or stock',
          description: 'Make a 30-second call to a local store or cafe to ask one simple question.',
          suggestedSuds: 48,
        },
      },
      {
        id: 'u5-n5',
        unitId: 'unit-5',
        orderInUnit: 5,
        globalOrder: 25,
        kind: 'boss',
        title: 'Speak in a Group',
        subtitle: 'Unit 5 Boss • Share a thought in a group of 3+',
        estimatedMinutes: 6,
        xpReward: 75,
        sudsRange: [60, 75],
        focusAreas: ['work_school', 'making_friends', 'assertiveness'],
        missionPrompt:
          'In a meeting, class, study group, or group hangout of 3+ people, speak up once — ask a question, build on someone’s point, or share a short story.',
        missionTips: [
          'Speaking early in the meeting lowers anticipatory anxiety.',
          'Focus on contributing something helpful, not performing.',
        ],
        suggestedSafetyBehaviors: [
          'Staying silent the entire session',
          'Waiting for the "perfect" moment until it passes',
          'Typing in chat when I wanted to speak',
        ],
        smallerStep: {
          title: 'Second someone’s point out loud',
          description: 'Speak up briefly to agree or add one sentence to someone else’s idea.',
          suggestedSuds: 52,
        },
      },
    ],
  },

  // =========================================================================
  // UNIT 6: DEEPENING CONNECTION & STAYING STEADY (SUDS 65–90)
  // =========================================================================
  {
    id: 'unit-6',
    order: 6,
    title: 'Deepening Connection & Staying Steady',
    subtitle: 'Build lasting friendships and break the post-event replay loop.',
    sudsRange: [65, 90],
    accentColor: colors.emerald,
    lipColor: colors.emeraldLip,
    softColor: colors.emeraldSoft,
    nodes: [
      {
        id: 'u6-n1',
        unitId: 'unit-6',
        orderInUnit: 1,
        globalOrder: 26,
        kind: 'lesson',
        title: 'Stopping Post-Event Replay',
        subtitle: 'CBT Lesson • Close the courtroom after social events',
        estimatedMinutes: 2,
        xpReward: 25,
        sudsRange: [50, 60],
        focusAreas: ['making_friends', 'work_school', 'small_talk'],
        lessonCards: [
          {
            type: 'concept',
            title: 'The post-mortem makes good moments feel bad',
            body: 'After socializing, Clark & Wells describe "post-event processing" — replaying every sentence through a harsh inner critic until even a warm hangout feels embarrassing.',
            takeaway: 'When the replay starts, name it ("That’s the replay loop") and use the 2-Minute Loop Closer.',
            pipMood: 'calm',
          },
          {
            type: 'quiz',
            prompt: 'Hours after a hangout, your brain zooms in on one slightly awkward joke you made. What helps most?',
            options: [
              'Zoom out to the whole event, offer friend-level kindness, and intentionally close the loop',
              'Analyze the joke for 45 minutes to be 100% sure nobody hated it',
              'Text everyone to apologize repeatedly',
            ],
            correctIndex: 0,
            explanation: 'Rumination disguises itself as problem-solving, but zooming out and closing the loop lets your nervous system settle.',
          },
        ],
      },
      {
        id: 'u6-n2',
        unitId: 'unit-6',
        orderInUnit: 2,
        globalOrder: 27,
        kind: 'drill',
        title: 'Core Belief Evidence Builder',
        subtitle: 'Reflection Drill • Collect proof of your real courage',
        estimatedMinutes: 3,
        xpReward: 30,
        sudsRange: [50, 60],
        focusAreas: ['making_friends', 'work_school', 'assertiveness'],
        lessonCards: [
          {
            type: 'concept',
            title: 'Your evidence log tells a truer story',
            body: 'Old beliefs like "I’m bad at people" fade when you stack real-world counter-evidence. Every small step you took in Units 1–5 is proof you can show up and connect.',
            takeaway: 'Confidence is built by evidence, not waiting to feel fearless.',
            pipMood: 'proud',
          },
          {
            type: 'reflection',
            prompt: 'Name one real moment from recent weeks that went better than your anxiety predicted.',
            placeholder: 'e.g., I spoke up in class and two people nodded and agreed...',
            exampleHint: 'Keep this memory handy whenever your inner critic gets loud.',
          },
        ],
      },
      {
        id: 'u6-n3',
        unitId: 'unit-6',
        orderInUnit: 3,
        globalOrder: 28,
        kind: 'mission',
        title: 'Initiate or Join a Hangout',
        subtitle: 'Field Mission • Invite someone or say yes to plans',
        estimatedMinutes: 10,
        xpReward: 65,
        sudsRange: [65, 80],
        focusAreas: ['making_friends'],
        missionPrompt:
          'Invite someone you enjoy to grab coffee, lunch, or a walk — or say yes to a social invitation you would normally decline — and stay for at least 30 minutes.',
        missionTips: [
          'Propose something specific and low-pressure: "Want to grab coffee Saturday morning?"',
          'Afterward, use the Rumination Breaker if the replay starts.',
        ],
        suggestedSafetyBehaviors: [
          'Canceling last minute',
          'Staying glued to one safe person the whole time',
          'Making up an excuse to leave after 10 minutes',
        ],
        smallerStep: {
          title: 'Suggest a 20-minute coffee or walk',
          description: 'Invite a friend or coworker for a short, time-boxed catch-up.',
          suggestedSuds: 58,
        },
      },
      {
        id: 'u6-n4',
        unitId: 'unit-6',
        orderInUnit: 4,
        globalOrder: 29,
        kind: 'mission',
        title: 'Own a Visible Moment',
        subtitle: 'Field Mission • Be seen without shrinking back',
        estimatedMinutes: 10,
        xpReward: 70,
        sudsRange: [70, 85],
        focusAreas: ['work_school', 'everyday_public', 'assertiveness'],
        missionPrompt:
          'Step into a visible moment you usually dodge — sit near the front, introduce yourself to someone new at an event, or lead a brief update — with relaxed posture and outward focus.',
        missionTips: [
          'Let your hands and voice be natural — even slight nerves look totally normal from the outside.',
          'Anchor on 1–2 friendly faces or the goal of your message.',
        ],
        suggestedSafetyBehaviors: [
          'Hiding in the back row',
          'Reading straight off notes without looking up',
          'Shrinking my posture or crossing my arms tightly',
        ],
        smallerStep: {
          title: 'Introduce yourself to one new person',
          description: 'Walk up to one person at a class, event, or workplace and say hi.',
          suggestedSuds: 62,
        },
      },
      {
        id: 'u6-n5',
        unitId: 'unit-6',
        orderInUnit: 5,
        globalOrder: 30,
        kind: 'boss',
        title: 'Your Signature Bold Step',
        subtitle: 'Unit 6 Boss • Take on a meaningful challenge from your ladder',
        estimatedMinutes: 15,
        xpReward: 100,
        sudsRange: [75, 90],
        focusAreas: ['everyday_public', 'small_talk', 'making_friends', 'work_school', 'assertiveness'],
        missionPrompt:
          'Choose a meaningful high-value social challenge from your own life or Fear Ladder — a presentation, a party, an honest conversation, or a new group — drop one safety shield, and test your prediction.',
        missionTips: [
          'Look how far you have come since Unit 1. Pip is cheering for you!',
          'Whatever happens, taking a bold step aligned with your values is the real win.',
        ],
        suggestedSafetyBehaviors: [
          'Postponing until I feel 100% ready',
          'Over-rehearsing every possible outcome',
          'Replaying the event critically afterward',
        ],
        smallerStep: {
          title: 'Take the first 10 minutes of your bold step',
          description: 'Commit to just showing up for the first 10 minutes — you can reassess after that.',
          suggestedSuds: 68,
        },
      },
    ],
  },
];

export const ALL_PATH_NODES: PathNode[] = CURRICULUM_UNITS.flatMap(
  (unit) => unit.nodes,
);

export function getNodeById(nodeId: string): PathNode | undefined {
  return ALL_PATH_NODES.find((node) => node.id === nodeId);
}

export function getUnitById(unitId: string): CurriculumUnit | undefined {
  return CURRICULUM_UNITS.find((unit) => unit.id === unitId);
}
