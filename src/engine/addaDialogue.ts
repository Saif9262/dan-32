import type { SeatIndex } from '../types/game.ts';

export type AddaMood = 'talk' | 'laugh' | 'smile' | 'sigh' | 'angry';

export interface AddaSpeechLine {
  seat: SeatIndex;
  textBn: string;
  textEn: string;
  mood: AddaMood;
  durationMs?: number;
}

export interface AddaStoryBeat {
  seatOffset: 0 | 1 | 2;
  delayMs: number;
  textBn: string;
  textEn: string;
  mood: AddaMood;
  durationMs: number;
}

export interface AddaPhraseLine {
  textBn: string;
  textEn: string;
  mood: AddaMood;
}

export const QUICK_ADDA_PHRASES: Array<{
  id: string;
  labelBn: string;
  labelEn: string;
  textBn: string;
  textEn: string;
  mood: AddaMood;
  replyPool: AddaPhraseLine[];
}> = [
  {
    id: 'story_ask',
    labelBn: 'নতুন গল্প বলো!',
    labelEn: 'Tell a fresh story!',
    textBn: 'আড্ডা তো দারুণ জমেছে, নতুন একটা মজার গল্প শোনাও তো!',
    textEn: 'The baithak is lively—tell us a fresh funny story!',
    mood: 'smile',
    replyPool: [
      {
        textBn: 'হাহা! অবশ্যই, একদম তাজা এক মজার ঘটনা শোনো...',
        textEn: 'Haha! Sure, listen to a brand new funny story...',
        mood: 'laugh',
      },
      {
        textBn: 'এই তো চাই! চায়ে চুমুক দিয়ে দারুণ একটা গল্প বলি শোনো!',
        textEn: 'That is the spirit! Let me sip tea and share a great story!',
        mood: 'talk',
      },
    ],
  },
  {
    id: 'great_move',
    labelBn: 'দারুণ চাল!',
    labelEn: 'Nice play!',
    textBn: 'আরে বাহ! কী দারুণ চাল দিলে ভাই!',
    textEn: 'Oh nice! What a brilliant card play!',
    mood: 'smile',
    replyPool: [
      {
        textBn: 'হাহা ধন্যবাদ! আসল চমক তো এখনো বাকি আছে!',
        textEn: 'Haha thanks! The real surprise is still coming!',
        mood: 'laugh',
      },
      {
        textBn: 'চেষ্টা করলাম আরকি, তোমাদের সাথে খেলতে দারুণ মজা!',
        textEn: 'Just trying my best—playing with you all is so much fun!',
        mood: 'smile',
      },
      {
        textBn: 'হাত কাঁপছিল একটু, কিন্তু শেষমেশ ঠিক জায়গায় বসেছে—হাহা!',
        textEn: 'Hand was shaking a bit, yet it landed right on spot—haha!',
        mood: 'laugh',
      },
      {
        textBn: 'চুপচাপ বসে বসে এটাই হিসাব করছিলাম এতক্ষণ!',
        textEn: 'Sitting quietly was just me calculating this exact move!',
        mood: 'smile',
      },
      {
        textBn: 'আরে বস, তালিটা কিন্তু এবার আমার পাওনা হয়ে গেল!',
        textEn: 'Come on boss, I earned a round of applause for that one!',
        mood: 'laugh',
      },
      {
        textBn: 'ভাগ্য আর বুদ্ধি একসাথে কাজ করলে এমনই হয় ভাই!',
        textEn: 'When luck and brains team up, magic like this happens!',
        mood: 'smile',
      },
    ],
  },
  {
    id: 'good_cards',
    labelBn: 'হাত কিন্তু গরম!',
    labelEn: 'Strong hand!',
    textBn: 'আজ সবার হাতেই মনে হচ্ছে বড় কার্ড লুকানো আছে!',
    textEn: 'Looks like everyone is hiding big cards today!',
    mood: 'talk',
    replyPool: [
      {
        textBn: 'হাহা, একদম চুপচাপ থাকো—বড় দানটা কিন্তু আমিই নেব!',
        textEn: 'Haha, stay quiet—I am taking the big trick!',
        mood: 'laugh',
      },
      {
        textBn: 'আমার হাতের কথা জিজ্ঞেস করো না ভাই, হাসতে হাসতে দিন যাবে!',
        textEn: 'Do not ask about my hand—we will laugh all evening!',
        mood: 'laugh',
      },
      {
        textBn: 'বড় কার্ড থাকুক আর ছোট, আড্ডার জোরেই সব পুষিয়ে যাবে!',
        textEn: 'Big cards or tiny ones, good banter makes up for everything!',
        mood: 'smile',
      },
      {
        textBn: 'তোর মুখের হাসি দেখেই বুঝে গেছি পকেটে ৩০-৩১ আছে!',
        textEn: 'Just seeing that grin tells me you are hiding 30 and 31!',
        mood: 'laugh',
      },
      {
        textBn: 'আরে আমার হাতে তো শুধু চুনোপুঁটি, তোদের লড়াই দেখতে ভালো লাগছে!',
        textEn: 'Mine are all minnows—just enjoying watching you heavyweights fight!',
        mood: 'talk',
      },
      {
        textBn: 'সবাই দেখি তলে তলে বারুদ জমিয়ে বসে আছিস রে!',
        textEn: 'Everyone is secretly stockpiling fireworks under the table!',
        mood: 'smile',
      },
    ],
  },
  {
    id: 'tea_cheers',
    labelBn: 'চা-আড্ডা জমেছে!',
    labelEn: 'Cheers to tea!',
    textBn: 'গরম চা আর কার্ডের আড্ডা—এর চেয়ে শান্তি আর কী হতে পারে!',
    textEn: 'Hot tea and card baithak—nothing beats this peace!',
    mood: 'smile',
    replyPool: [
      {
        textBn: 'একদম খাঁটি কথা! বিকেলটা যেন পুরো জমে গেল!',
        textEn: 'So true! The whole afternoon just came alive!',
        mood: 'smile',
      },
      {
        textBn: 'হাহা, চা শেষ হলেই কিন্তু আরেক কাপ লাগবে!',
        textEn: 'Haha, once this tea finishes, we will need another cup!',
        mood: 'laugh',
      },
      {
        textBn: 'সাথে দুইটা মচমচে সিঙ্গারা হলে তো স্বর্গ নেমে আসত ভাই!',
        textEn: 'Add two crispy singaras on the side and it feels like heaven!',
        mood: 'smile',
      },
      {
        textBn: 'দুনিয়ার সব টেনশন চায়ের কাপে গলে মিশে গেল যেন!',
        textEn: 'Feels like all the worries of the world melted right into this cup!',
        mood: 'talk',
      },
      {
        textBn: 'বন্ধুরা পাশে থাকলে রঙ চা-ও অমৃত মনে হয় রে!',
        textEn: 'With friends around, even plain black tea tastes like nectar!',
        mood: 'smile',
      },
      {
        textBn: 'হাহা, চায়ের কাপ উঠলেই আমাদের গল্পের ইঞ্জিন চালু হয়!',
        textEn: 'Haha, lifting the teacup immediately starts our storytelling engine!',
        mood: 'laugh',
      },
    ],
  },
  {
    id: 'adult_tease',
    labelBn: 'দুষ্টু আড্ডা দাও!',
    labelEn: 'Cheeky adult banter!',
    textBn: 'আরে সারাদিন শুধু ভদ্র কথা বললে হবে? একটু দুষ্টু-মিষ্টি ১৮+ আড্ডা হোক!',
    textEn: 'Why stay serious all day? Let us hear some cheeky grown-up banter!',
    mood: 'laugh',
    replyPool: [
      {
        textBn: 'হাহা, আসল কথা বলেছিস! তোর গোপন রাত-জাগা ফোনের গল্পটা ফাঁস করি নাকি?',
        textEn: 'Haha, now you are talking! Should I spill your late-night phone secret?',
        mood: 'laugh',
      },
      {
        textBn: 'ওরে বাবা! বিয়ের পর বউয়ের বকুনি খাওয়ার গল্প শুনবি নাকি প্রেমের কেচ্ছা? হাহা!',
        textEn: 'Oh boy! Want spouse curfew stories or secret romance tales? Haha!',
        mood: 'laugh',
      },
      {
        textBn: 'চুপ থাক, তোর পারফিউম আর গোপন ডেটিংয়ের খবর কিন্তু আমি সব জানি—হাহা!',
        textEn: 'Hush, I know all about your fancy cologne and secret dinner dates—haha!',
        mood: 'laugh',
      },
      {
        textBn: 'আসল মজা তো তখনি, যখন প্রেমিকা মেসেজ করে আর হাতের কার্ড পড়ে যায়!',
        textEn: 'The real fun is when your crush texts and you fumble your best card!',
        mood: 'smile',
      },
      {
        textBn: 'হাহা, দরজাটা ভেজিয়ে নে—এবার ব্যাচেলর ফ্ল্যাটের কেচ্ছা শুরু হবে!',
        textEn: 'Haha, shut the door—bachelor flat confessions are about to begin!',
        mood: 'laugh',
      },
      {
        textBn: 'বউ ভাবছে আমরা পড়াশোনা করছি, এদিকে চলছে দুষ্টু প্রেমের আসর—হাহা!',
        textEn: 'Spouses think we are having serious meetings, while it is pure cheeky banter!',
        mood: 'laugh',
      },
    ],
  },
];

export const ADDA_LINES = {
  matchStart: [
    {
      textBn: 'বিসমিল্লাহ বলে শুরু করা যাক—আজ আড্ডা জমে ক্ষীর হবে!',
      textEn: 'Let us begin—today’s baithak is going to be unforgettable!',
      mood: 'smile' as AddaMood,
    },
    {
      textBn: 'দেখি কার কপালে আজ প্রথম ডিলার হওয়া লেখা আছে!',
      textEn: 'Let us see who draws the highest card to deal first!',
      mood: 'talk' as AddaMood,
    },
    {
      textBn: 'যে হারবে তাকে কিন্তু পরের দফায় সিঙ্গারা খাওয়াতে হবে, হাহা!',
      textEn: 'Whoever loses has to treat us to singaras next round, haha!',
      mood: 'laugh' as AddaMood,
    },
    {
      textBn: 'ফোন সাইলেন্ট কর সবাই—এখন শুধু কার্ড, চা আর জমাটি গল্প!',
      textEn: 'Silence your phones—now it is pure cards, tea, and stories!',
      mood: 'smile' as AddaMood,
    },
    {
      textBn: 'নতুন আসর, নতুন ভাগ্য—আজ কে কত বড় দান মারে দেখা যাক!',
      textEn: 'Fresh match, fresh luck—let us see who pulls off the boldest tricks!',
      mood: 'talk' as AddaMood,
    },
    {
      textBn: 'হাহা, আজকের ম্যাচের স্কোরবোর্ডে কার নাম সবার উপরে থাকে দেখবো!',
      textEn: 'Haha, let us see whose name sits on top of the scoreboard today!',
      mood: 'laugh' as AddaMood,
    },
    {
      textBn: 'বস, হাত কিন্তু গরম করে এনেছি—আজ আর ছাড়াছাড়ি নেই!',
      textEn: 'Boss, I warmed up my hands today—no going easy!',
      mood: 'smile' as AddaMood,
    },
    {
      textBn: 'গরম চায়ের অর্ডার দিয়ে রাখিস—লড়াই কিন্তু লম্বা চলবে!',
      textEn: 'Keep hot tea on standby—this battle is going to be epic!',
      mood: 'talk' as AddaMood,
    },
  ],
  shuffling: [
    {
      textBn: 'ভালো করে শাফল দাও, সব বড় কার্ড যেন এক দিকে জমে না থাকে!',
      textEn: 'Shuffle well so all the big cards do not clump together!',
      mood: 'talk' as AddaMood,
    },
    {
      textBn: 'কার্ড মেশানোর শব্দেই যেন আড্ডার আসল আমেজ চলে আসে!',
      textEn: 'Just the sound of shuffling brings the baithak mood alive!',
      mood: 'smile' as AddaMood,
    },
    {
      textBn: 'হাহা, হাতের কসরত তো দারুণ—মনে হচ্ছে জাদু দেখাচ্ছ!',
      textEn: 'Haha, great shuffling hands—looks like a magic show!',
      mood: 'laugh' as AddaMood,
    },
    {
      textBn: 'আরে এমনভাবে মেশাচ্ছিস যেন ভর্তা বানাচ্ছিস—ভালো করে দে!',
      textEn: 'Shuffling like you are mashing bhorta—mix them cleanly!',
      mood: 'laugh' as AddaMood,
    },
    {
      textBn: 'নিচের ৩২ নম্বরটা যেন ভুল করে উপরে উঠে না আসে—সাবধান!',
      textEn: 'Make sure #32 at the bottom does not sneak back to the top!',
      mood: 'talk' as AddaMood,
    },
    {
      textBn: 'কার্ডের ঝনঝনানি শুনেই তো মনটা চনমনে হয়ে উঠল!',
      textEn: 'Hearing the riffle of cards already perks the mood right up!',
      mood: 'smile' as AddaMood,
    },
    {
      textBn: 'দুইবার বেশি শাফল দাও, আগের রাউন্ডের বদনজর কেটে যাবে—হাহা!',
      textEn: 'Give two extra shuffles to wash off last round’s bad luck—haha!',
      mood: 'laugh' as AddaMood,
    },
    {
      textBn: 'একদম প্রো ডিলারের মতো হাত চলছে দেখছি আজ!',
      textEn: 'Hands moving like a pro dealer at the table today!',
      mood: 'smile' as AddaMood,
    },
  ],
  cutting: [
    {
      textBn: 'মন দিয়ে কাটো ভাই, ভাগ্য কিন্তু এই কাটার ওপরই ঘোরে!',
      textEn: 'Cut carefully—luck often turns right on this cut!',
      mood: 'talk' as AddaMood,
    },
    {
      textBn: 'কয়টা কার্ড কাটছ? মাঝখান থেকে একটা নিখুঁত কাট দাও!',
      textEn: 'How many are you cutting? Make a clean split right there!',
      mood: 'smile' as AddaMood,
    },
    {
      textBn: 'হাহা, এমনভাবে কাটছ যেন সোনার খনি খুঁজছ!',
      textEn: 'Haha, cutting so carefully as if hunting for gold!',
      mood: 'laugh' as AddaMood,
    },
    {
      textBn: 'ভালো করে মেপে কাটো—ওপরের ভাগেই নাকি সব বড় কার্ড লুকানো!',
      textEn: 'Measure that split well—rumor says all the high cards hide on top!',
      mood: 'talk' as AddaMood,
    },
    {
      textBn: 'বাম চোখ চুলকাচ্ছে নাকি? বুঝলাম, বড় কার্ড আনতে যাচ্ছ—হাহা!',
      textEn: 'Left eye itching? Got it, you are cutting for heavy cards—haha!',
      mood: 'laugh' as AddaMood,
    },
    {
      textBn: 'অল্প করে কাটলে কিন্তু আসল মজা থাকে না, মাঝামাঝি কাট দাও!',
      textEn: 'A tiny cut takes away the suspense—split near the middle!',
      mood: 'smile' as AddaMood,
    },
    {
      textBn: 'ডিলারের সব ফন্দি এই এক কাটেই উল্টে যাবে দেখো!',
      textEn: 'All the dealer’s tricks get flipped in one clean cut!',
      mood: 'talk' as AddaMood,
    },
    {
      textBn: 'তাড়াহুড়ো নেই, মনমতো কার্ড গুনে কাট করো!',
      textEn: 'No rush—pick the exact stack split you feel lucky with!',
      mood: 'smile' as AddaMood,
    },
  ],
  dealing: [
    {
      textBn: 'এক এক করে সবার হাতে কার্ড পৌঁছে যাচ্ছে...',
      textEn: 'Cards going around hand to hand, one by one...',
      mood: 'talk' as AddaMood,
    },
    {
      textBn: 'ডানদিক থেকে ঘুরিয়ে দাও—নিয়মমতো সুন্দর বণ্টন!',
      textEn: 'Dealing counter-clockwise cleanly by the rules!',
      mood: 'smile' as AddaMood,
    },
    {
      textBn: 'দেখি এবার আমার ভাগে কোন কোন রাজকীয় কার্ড পড়ে!',
      textEn: 'Let us see which high cards land in my hand!',
      mood: 'talk' as AddaMood,
    },
    {
      textBn: 'আরে আমার দিকে ৩০-৩১ দুটো একটু ঠেলে দিও তো—হাহা!',
      textEn: 'Hey, slide the 30 and 31 slightly my way please—haha!',
      mood: 'laugh' as AddaMood,
    },
    {
      textBn: 'একটা করে কার্ড নামছে আর বুকের ধুকপুকুনি বাড়ছে!',
      textEn: 'Every card landing raises the heartbeat at the table!',
      mood: 'smile' as AddaMood,
    },
    {
      textBn: 'সবার শেষে আমার ভাগে ভালো কার্ড আসবে—দেখো!',
      textEn: 'Best cards always arrive right at the end of the deal!',
      mood: 'talk' as AddaMood,
    },
    {
      textBn: 'ডিলিং স্পিড তো দারুণ, একদম সিনেমার দৃশ্যের মতো!',
      textEn: 'Smooth dealing rhythm—straight out of a classic movie scene!',
      mood: 'smile' as AddaMood,
    },
    {
      textBn: 'বিসমিল্লাহ—প্রথম কার্ডটা বড় দেখেই মন ভরে গেল!',
      textEn: 'Seeing a big first card already lifts the spirits!',
      mood: 'laugh' as AddaMood,
    },
  ],
  highBid: [
    {
      textBn: 'আজ হাতে বারুদ আছে, বড় বিড ধরতে ভয় নেই!',
      textEn: 'Got strong cards today—not afraid of a bold bid!',
      mood: 'laugh' as AddaMood,
    },
    {
      textBn: 'সাহস করেই বললাম, দেখা যাক কত দান তুলতে পারি!',
      textEn: 'Going bold this round—let us see how many tricks I take!',
      mood: 'talk' as AddaMood,
    },
    {
      textBn: 'হাহা, বড় বিড শুনেই দেখি সবার ভ্রু কুঁচকে গেল!',
      textEn: 'Haha, seeing everyone raise eyebrows at that bold bid!',
      mood: 'laugh' as AddaMood,
    },
    {
      textBn: 'ঝুঁকি না নিলে কি আর আড্ডায় আসল জিতের স্বাদ পাওয়া যায়?',
      textEn: 'Without bold bids, where is the thrill of winning at the baithak?',
      mood: 'smile' as AddaMood,
    },
    {
      textBn: 'আজ স্কোরবোর্ডে বড় লাফ দেব—লিখে রাখো!',
      textEn: 'Taking a huge leap on the scoreboard this round—mark my words!',
      mood: 'laugh' as AddaMood,
    },
    {
      textBn: 'এমন হাত রোজ আসে না, তাই কথায় একদম কম দিইনি!',
      textEn: 'A hand like this does not show up daily, so I bid full strength!',
      mood: 'talk' as AddaMood,
    },
  ],
  lowBid: [
    {
      textBn: 'আজ একটু সাবধানেই খেলি, নিরাপদ বিডই ভালো!',
      textEn: 'Playing cautious this round—a safe bid is wise!',
      mood: 'talk' as AddaMood,
    },
    {
      textBn: 'ধীরে চলো নীতি, অযথা ঝুঁকি নেবো না ভাই!',
      textEn: 'Slow and steady—no unnecessary risks!',
      mood: 'smile' as AddaMood,
    },
    {
      textBn: 'কম কথায় বড় কাজ—নীরব বিডেই আসল কৌশল!',
      textEn: 'Fewer promises, steady points—that is the smart strategy!',
      mood: 'smile' as AddaMood,
    },
    {
      textBn: 'হাহা, বেশি লোভ করে আগের বার ঠকেছিলাম, আজ একদম হিসেবি!',
      textEn: 'Haha, got burned being greedy before—playing smart math today!',
      mood: 'laugh' as AddaMood,
    },
    {
      textBn: 'ছোট বিড বলে হালকা নিও না—পকেট ভরে নেব কিন্তু!',
      textEn: 'Do not underestimate a modest bid—points add up fast!',
      mood: 'talk' as AddaMood,
    },
    {
      textBn: 'চায়ে চুমুক দিয়ে ঠান্ডা মাথায় খেলব এই রাউন্ড!',
      textEn: 'Sipping tea and playing cool-headed all through this round!',
      mood: 'smile' as AddaMood,
    },
  ],
  trickWinAI: [
    {
      textBn: 'হাহা! এই দানটা তো সোজা আমার ঝুলিতে এলো!',
      textEn: 'Haha! That trick came straight into my pocket!',
      mood: 'laugh' as AddaMood,
    },
    {
      textBn: 'বাহ! ঠিক সময়ে বড় কার্ডটা চাল দিয়েছি!',
      textEn: 'Nice! Played the big card at the exact right moment!',
      mood: 'smile' as AddaMood,
    },
    {
      textBn: 'কী চাল দিলাম দেখলে? একেবারে নিশানায়!',
      textEn: 'Did you see that play? Right on target!',
      mood: 'laugh' as AddaMood,
    },
    {
      textBn: 'চুপচাপ ওত পেতে বসেছিলাম—একদম মওকা বুঝে ছোঁ মারলাম!',
      textEn: 'Waited patiently in the grass—struck at the exact second!',
      mood: 'laugh' as AddaMood,
    },
    {
      textBn: 'এই দানের মালিক কিন্তু আমি-ই ছিলাম শুরু থেকে!',
      textEn: 'I had my name written on this trick from the very start!',
      mood: 'smile' as AddaMood,
    },
    {
      textBn: 'আরে ভাই, একটু সাইড দাও—কার্ডের রাজা এসে গেছে—হাহা!',
      textEn: 'Make some room, folks—the heavy card just arrived—haha!',
      mood: 'laugh' as AddaMood,
    },
    {
      textBn: 'ভদ্রভাবেই দানটা তুলে নিলাম, কিছু মনে করো না—হাহা!',
      textEn: 'Politely scooping this trick into my pile, no hard feelings—haha!',
      mood: 'smile' as AddaMood,
    },
    {
      textBn: 'হিসাব কষেই রেখেছিলাম কার হাতে কী আছে!',
      textEn: 'Already counted out who had what left in hand!',
      mood: 'talk' as AddaMood,
    },
  ],
  trickWinHuman: [
    {
      textBn: 'আরে দারুণ চাল! একদম চমকে দিলে সবাইকে!',
      textEn: 'What a play! You surprised everyone at the table!',
      mood: 'smile' as AddaMood,
    },
    {
      textBn: 'হাহা, তুমি দেখি আমাদের কোনো সুযোগই দিচ্ছ না!',
      textEn: 'Haha, looks like you are not leaving us any chance!',
      mood: 'laugh' as AddaMood,
    },
    {
      textBn: 'খুব সুন্দর খেলেছ—এই দানটা তোমার প্রাপ্য ছিল!',
      textEn: 'Well played—you truly earned that trick!',
      mood: 'talk' as AddaMood,
    },
    {
      textBn: 'বাপরে! এত বড় কার্ড যে এখনো লুকানো ছিল, টেরই পাইনি!',
      textEn: 'Whoa! Had no clue you were still holding a card that big!',
      mood: 'laugh' as AddaMood,
    },
    {
      textBn: 'চোখে ধুলো দিয়ে সুন্দর দান মেরে দিলে তো ভাই!',
      textEn: 'Pulled a fast one and cleanly swept that trick!',
      mood: 'smile' as AddaMood,
    },
    {
      textBn: 'মানতেই হবে—তোমার মাথার হিসাব একদম ক্যালকুলেটরের মতো!',
      textEn: 'Got to admit—your card counting is sharp as a calculator!',
      mood: 'smile' as AddaMood,
    },
    {
      textBn: 'হাহা, আমাদের সব প্ল্যান এক চালেই বানচাল করে দিলে!',
      textEn: 'Haha, you wrecked all our plans with a single card!',
      mood: 'laugh' as AddaMood,
    },
    {
      textBn: 'বস, সাবধানে খেলতে হবে দেখছি—তুমি তো ভয়ংকর ফর্মে আছ!',
      textEn: 'Gotta watch out—you are in unstoppable form today!',
      mood: 'talk' as AddaMood,
    },
  ],
  teaSip: [
    {
      textBn: 'আহ! গরম দুধ চায়ের চুমুকে যেন প্রাণটা জুড়িয়ে গেল!',
      textEn: 'Ah! That sip of hot milk tea refreshed my soul!',
      mood: 'smile' as AddaMood,
    },
    {
      textBn: 'চাটা কিন্তু দারুণ বানিয়েছে—এলাচের গন্ধ ভাসছে!',
      textEn: 'This tea is brewed wonderfully—love that cardamom aroma!',
      mood: 'smile' as AddaMood,
    },
    {
      textBn: 'গরম চায়ের সাথে আড্ডা—ব্যাটারি একদম ১০০% চার্জ হয়ে গেল!',
      textEn: 'Hot tea with good company—battery recharged straight to 100%!',
      mood: 'laugh' as AddaMood,
    },
    {
      textBn: 'আহা, চিনি আর দুধের মাপ একদম নিখুঁত হয়েছে আজ!',
      textEn: 'Oh, the milk and sugar balance is spot-on today!',
      mood: 'smile' as AddaMood,
    },
    {
      textBn: 'গরম চায়ে ফুঁ দিয়ে চুমুক দেওয়ার মজাই আলাদা রে ভাই!',
      textEn: 'Blowing on steaming tea and taking a sip hits completely different!',
      mood: 'talk' as AddaMood,
    },
    {
      textBn: 'হাহা, চা না থাকলে আমার মগজের কার্ড হিসাবই চালু হয় না!',
      textEn: 'Haha, my card-counting brain refuses to boot up without tea!',
      mood: 'laugh' as AddaMood,
    },
  ],
  snackEat: [
    {
      textBn: 'সিঙ্গারাটা দারুণ মচমচে হয়েছে! আরেকটা নিলে ক্ষতি নেই!',
      textEn: 'This singara is so crispy! Having another would not hurt!',
      mood: 'laugh' as AddaMood,
    },
    {
      textBn: 'গরম নাশতা আর কার্ডের আসর—জুটি একদম জমে গেছে!',
      textEn: 'Warm snacks and a card gathering—the perfect match!',
      mood: 'smile' as AddaMood,
    },
    {
      textBn: 'মুচমুচে পেঁয়াজু আর সিঙ্গারা—খেয়ে তো হাতের কার্ডও মিষ্টি লাগছে!',
      textEn: 'Crispy piyaju and singaras—even my bad cards taste sweeter now!',
      mood: 'laugh' as AddaMood,
    },
    {
      textBn: 'মিষ্টিটা মুখে দিতেই গলে গেল, দারুণ বানিয়েছে তো!',
      textEn: 'That sweet practically melted in my mouth—amazing!',
      mood: 'smile' as AddaMood,
    },
    {
      textBn: 'পেটে নাশতা থাকলে খেলায় মন বসে—আরেক প্লেট আনতে বলব নাকি?',
      textEn: 'Good snacks sharpen focus—should we order another plate?',
      mood: 'talk' as AddaMood,
    },
    {
      textBn: 'হাহা, কার্ডের চেয়ে এখন প্লেটের দিকেই সবার নজর বেশি!',
      textEn: 'Haha, everyone is eyeing the snack plate more than the cards!',
      mood: 'laugh' as AddaMood,
    },
  ],
  roundMadeBid: [
    {
      textBn: 'হাহা, যাক কথা রাখতে পারলাম—বিড ঠিকই উঠেছে!',
      textEn: 'Haha, kept my word—made the bid cleanly!',
      mood: 'laugh' as AddaMood,
    },
    {
      textBn: 'হিসাব একদম মিলে গেছে—জমে উঠেছে স্কোর!',
      textEn: 'The math worked out cleanly—the score is heating up!',
      mood: 'smile' as AddaMood,
    },
    {
      textBn: 'বলেছিলাম না যত বলব তত তুলব! একদম পাক্কা হিসাব!',
      textEn: 'Told you I would hit my exact target! Clean calculation!',
      mood: 'laugh' as AddaMood,
    },
    {
      textBn: 'মাইনাস খাওয়ার হাত থেকে বেঁচে গেলাম—স্বস্তির নিঃশ্বাস!',
      textEn: 'Dodged the minus penalty cleanly—what a relief!',
      mood: 'smile' as AddaMood,
    },
    {
      textBn: 'পরের রাউন্ডে আরও বড় বিড ধরার আত্মবিশ্বাস চলে এলো!',
      textEn: 'Got the confidence to bid even bolder next round!',
      mood: 'talk' as AddaMood,
    },
    {
      textBn: 'কাঁটায় কাঁটায় বিড মিললে মনটা দারুণ ফুরফুরে লাগে!',
      textEn: 'Nailing the bid right on the dot feels awesome!',
      mood: 'smile' as AddaMood,
    },
  ],
  roundMissedBid: [
    {
      textBn: 'ইশ! একটুর জন্য বিডটা ফসকে গেল, পরের রাউন্ডে দেখা হবে!',
      textEn: 'Ah, missed the bid by a hair—will bounce back next round!',
      mood: 'sigh' as AddaMood,
    },
    {
      textBn: 'আরে ধুর! ভেবেছিলাম আরেকটা দান পাবোই!',
      textEn: 'Oh man! I was sure I would get one more trick!',
      mood: 'sigh' as AddaMood,
    },
    {
      textBn: 'উফফ, বেশি সাহস দেখাতে গিয়ে মাইনাস খেয়ে বসলাম—হাহা!',
      textEn: 'Oof, got too brave and took a minus—haha!',
      mood: 'laugh' as AddaMood,
    },
    {
      textBn: 'তোমাদের আড্ডায় মনোযোগ দিতে গিয়ে নিজের দানই ভুলে গেলাম!',
      textEn: 'Got so caught up in the jokes I miscounted my own tricks!',
      mood: 'sigh' as AddaMood,
    },
    {
      textBn: 'খেলায় হার-জিত আছেই—পরের রাউন্ডে সুদ-আসল তুলে নেব!',
      textEn: 'Wins and slips happen—coming back strong with interest next round!',
      mood: 'smile' as AddaMood,
    },
    {
      textBn: 'আহারে! এই রাউন্ডের পয়েন্টটা হাতছাড়া হয়ে গেল রে!',
      textEn: 'Darn it! Let those points slip right through my fingers!',
      mood: 'sigh' as AddaMood,
    },
  ],
  lateEatJoke: [
    {
      textBn: 'আরে {name}, চা-নাশতা তো ঠান্ডা হয়ে বরফ হয়ে গেল! হাতে কি গ্লু লাগানো নাকি—হাহা!',
      textEn: 'Hey {name}, your tea and snacks are freezing cold! Is your hand glued to the chair—haha!',
      mood: 'laugh' as AddaMood,
    },
    {
      textBn: 'ওই {name}! আমরা তো অর্ধেক সাবাড় করে দিলাম, তুই কি শুধু গন্ধ শুঁকে পেট ভরাবি?',
      textEn: 'Oi {name}! We already demolished half the plate—are you planning to eat by sniffing it?',
      mood: 'laugh' as AddaMood,
    },
    {
      textBn: 'ভাই {name}, তোর প্লেটের সিঙ্গারায় এবার পিঁপড়া লাইন দেবে—ক্লিক করে মুখে দে তো!',
      textEn: 'Bro {name}, ants are about to queue up for your singara—click and take a bite already!',
      mood: 'smile' as AddaMood,
    },
    {
      textBn: 'হাহা! {name} মনে হচ্ছে নাশতা সাজিয়ে জাদুঘরে রাখবে—খাবে না!',
      textEn: 'Haha! Looks like {name} is preserving those snacks for a museum exhibit!',
      mood: 'laugh' as AddaMood,
    },
    {
      textBn: 'এই {name}, গরম চা না খেলে কিন্তু পেয়ালায় বরফ জমে যাবে—এক চুমুক দে রে!',
      textEn: 'Hey {name}, drink up before ice forms on that hot tea—take a sip!',
      mood: 'smile' as AddaMood,
    },
    {
      textBn: '{name} তো দেখছি কার্ডের দিকে এমনভাবে তাকিয়ে আছে যেন নাশতার কথা ভুলেই গেছে—হাহা!',
      textEn: '{name} is staring at the cards so hard they completely forgot the snacks—haha!',
      mood: 'laugh' as AddaMood,
    },
    {
      textBn: 'ও {name}, এত ভদ্র হলে চলবে? বন্ধুরা সব খেয়ে নিলে পরে আফসোস করিস না যেন!',
      textEn: 'Hey {name}, no need to be shy! Do not complain later when we finish everything!',
      mood: 'smile' as AddaMood,
    },
    {
      textBn: 'হাহা, {name} কি ছবি তুলে ইনস্টাগ্রামে দেওয়ার অপেক্ষা করছে নাকি নাশতা খাবে?',
      textEn: 'Haha, is {name} waiting to photograph the plate first before taking a bite?',
      mood: 'laugh' as AddaMood,
    },
  ],
  lateEatAngry: [
    {
      textBn: 'এই {name}! এত শখ করে চা-নাশতা আনলাম, আর তুই এখনো ছুঁয়েও দেখলি না! এটা কোনো কথা হলো?',
      textEn: 'Hey {name}! We ordered fresh tea and snacks and you have not touched a thing! Come on!',
      mood: 'angry' as AddaMood,
    },
    {
      textBn: 'শোনো {name}, একদম মেজাজ খারাপ করে দিও না! এখনই না খেলে তোর ভাগটাও আমিই মেরে দেব!',
      textEn: 'Listen {name}, do not test my patience! Eat now or I am claiming your share too!',
      mood: 'angry' as AddaMood,
    },
    {
      textBn: 'আরে ধুর {name}! বাবুর্চি এত কষ্ট করে বানালো আর তুই ফেলে রেখেছিস! জলদি খা বলছি!',
      textEn: 'Oh come on {name}! The kitchen made it fresh and you are ignoring it! Eat right now!',
      mood: 'angry' as AddaMood,
    },
    {
      textBn: '{name}! তোর জন্য গরম চায়ে ধোঁয়া উড়ে শেষ হয়ে গেল, তবুও তোর হাত নড়ে না কেন রে?!',
      textEn: '{name}! All the steam is gone from your tea and your hand still has not moved?!',
      mood: 'angry' as AddaMood,
    },
    {
      textBn: 'ভাই {name}, এইরকম করলে পরেরবার কিন্তু আর তোর জন্য অর্ডার দেব না—বলে দিলাম!',
      textEn: 'Seriously {name}, keep ignoring your plate and next time we are not ordering for you!',
      mood: 'angry' as AddaMood,
    },
    {
      textBn: 'উফফ {name}! খেলার নেশায় কি খাওয়া-দাওয়া সব বাদ দিবি নাকি? আগে এক চুমুক দে!',
      textEn: 'Ugh {name}! Are you skipping food completely for cards? Take a sip first!',
      mood: 'angry' as AddaMood,
    },
    {
      textBn: 'হুঁ {name}, তোর প্লেট দেখে তো আমারই রাগ ধরে যাচ্ছে—বেচারি সিঙ্গারা কেঁদে ফেলবে তো!',
      textEn: 'Hmph {name}, looking at your untouched plate makes me mad—the poor singara is crying!',
      mood: 'angry' as AddaMood,
    },
    {
      textBn: 'এই শেষ ওয়ার্নিং {name}! পাঁচ গুনছি—এর মধ্যে চা বা নাশতায় হাত না দিলে আড্ডা বন্ধ!',
      textEn: 'Final warning {name}! Counting to five—touch that tea or snack or the banter stops!',
      mood: 'angry' as AddaMood,
    },
  ],
  lateTurnJoke: [
    {
      textBn: 'আরে {name}! কার্ড হাতে নিয়ে কি কবিতা লিখছ নাকি—একটা চাল দাও তো—হাহা!',
      textEn: 'Hey {name}! Writing poetry with those cards? Play a card already—haha!',
      mood: 'laugh' as AddaMood,
    },
    {
      textBn: 'ওই {name}, ভাবতে ভাবতে তো চায়ের জল শুকিয়ে যাবে! একটা কার্ড ফেলো ভাই!',
      textEn: 'Oi {name}, the tea will evaporate while you ponder! Drop a card, bro!',
      mood: 'smile' as AddaMood,
    },
    {
      textBn: 'হাহা! {name} মনে হয় ৩২টা কার্ডের সব কম্বিনেশন মাথায় ক্যালকুলেট করছে!',
      textEn: 'Haha! Looks like {name} is calculating all 32-card permutations in their head!',
      mood: 'laugh' as AddaMood,
    },
    {
      textBn: 'কী ব্যাপার {name}, হাতে কি সব ১-২-৩ নাকি যে ছাড়তেই পারছ না? হাহা!',
      textEn: 'What happened {name}, holding all 1-2-3s that you cannot let go? Haha!',
      mood: 'laugh' as AddaMood,
    },
    {
      textBn: 'ভাই {name}, পাড়ার মোড়ের জ্যামও এতক্ষণে ছুটে যেত—তোমার চাল এখনো বাকি!',
      textEn: 'Bro {name}, even neighborhood traffic jams clear faster than your turn!',
      mood: 'laugh' as AddaMood,
    },
    {
      textBn: 'হ্যালো {name}! আড্ডায় আছ তো, নাকি স্বপ্নে তাস খেলছ? এবার চাল দাও!',
      textEn: 'Hello {name}! Still in the room or playing cards in a dream? Your move!',
      mood: 'smile' as AddaMood,
    },
    {
      textBn: 'একটু ফাস্ট {name}! নাহলে সবাই মিলে তোমার হাতের কার্ড উঁকি দিয়ে দেখে নেব কিন্তু—হাহা!',
      textEn: 'Speed it up {name}! Or we might all peek at your hand—haha!',
      mood: 'laugh' as AddaMood,
    },
    {
      textBn: '{name}, কার্ডের দিকে তাকিয়ে ধ্যান করছ নাকি? চা-টা তো ঠান্ডা হয়ে গেল!',
      textEn: '{name}, meditating over your cards? The tea is getting cold!',
      mood: 'smile' as AddaMood,
    },
  ],
  lateTurnAngry: [
    {
      textBn: 'আরে {name}! আর কতক্ষণ বসিয়ে রাখবি বল তো? রাত ভোর হয়ে যাবে তো!',
      textEn: 'Come on {name}! How long will you keep us waiting? It will be dawn soon!',
      mood: 'angry' as AddaMood,
    },
    {
      textBn: 'এই {name}! এত দেরি করলে কিন্তু জরিমানা হিসেবে আরেক প্রস্থ সিঙ্গারা খাওয়াতে হবে!',
      textEn: 'Hey {name}! Delay any longer and you owe everyone another round of singaras!',
      mood: 'angry' as AddaMood,
    },
    {
      textBn: 'ধুত্তুরি {name}! ছোট একটা চাল দিতে এত ঘণ্টা লাগে নাকি? জলদি ছাড়ো!',
      textEn: 'Ugh {name}! Does one move really take this long? Play it already!',
      mood: 'angry' as AddaMood,
    },
    {
      textBn: 'শোনো {name}, আমরা কি এখানে তাস খেলতে বসেছি নাকি মূর্তি হয়ে বসে থাকতে?! চালাও!',
      textEn: 'Listen {name}, are we here to play cards or sit like statues?! Make your move!',
      mood: 'angry' as AddaMood,
    },
    {
      textBn: 'ওই {name}! তোর চালের অপেক্ষায় আমার ঘুম চলে এলো তো—এবার অন্তত কার্ডটা ফেল!',
      textEn: 'Oi {name}! I am falling asleep waiting for your turn—drop the card now!',
      mood: 'angry' as AddaMood,
    },
    {
      textBn: 'ভাই {name}, একদম সময় নষ্ট করো না! ঝটপট সিদ্ধান্ত নিয়ে চাল দাও দেখি!',
      textEn: 'Bro {name}, stop stalling! Make a quick call and play!',
      mood: 'angry' as AddaMood,
    },
  ],
  highCardPlay: [
    {
      textBn: 'ওরে বাপরে! {name} একেবারে {card} নম্বর বোমা ফাটিয়ে দিলো টেবিলে!',
      textEn: 'Whoa! {name} just dropped the #{card} bomb straight onto the table!',
      mood: 'laugh' as AddaMood,
    },
    {
      textBn: 'আরে সাব্বাস! সোজা {card}?! {name} আজ কাউকে ছাড় দেবে না দেখছি!',
      textEn: 'Oh my! Straight #{card}?! {name} is showing zero mercy today!',
      mood: 'smile' as AddaMood,
    },
    {
      textBn: 'হায় খোদা! {card} দেখে তো আমার হাতের কার্ডগুলো কেঁপে উঠল—হাহা!',
      textEn: 'Goodness! Seeing #{card} made my whole hand tremble—haha!',
      mood: 'laugh' as AddaMood,
    },
    {
      textBn: 'উফফ, {name}-এর মেজাজ গরম! একেবারে {card} নামিয়ে টেবিল কাঁপিয়ে দিলো!',
      textEn: 'Oof, {name} means business! Dropping #{card} shook the whole table!',
      mood: 'laugh' as AddaMood,
    },
    {
      textBn: 'দেখেছ কাণ্ড! {card} লুকিয়ে রেখেছিল এতক্ষণ, আর এখন মারছে!',
      textEn: 'Look at that! Hiding #{card} all this time and dropping it now!',
      mood: 'smile' as AddaMood,
    },
    {
      textBn: 'বড় মহারাজ {card} হাজির! এই দান কে নেয় এবার দেখার বিষয়!',
      textEn: 'The heavyweight #{card} has arrived! Let us see who dares top that!',
      mood: 'talk' as AddaMood,
    },
    {
      textBn: 'হাহা! {name} তো {card} মেরে সবাইকে সতর্কবার্তা পাঠিয়ে দিলো!',
      textEn: 'Haha! {name} dropped #{card} as a warning shot to the entire table!',
      mood: 'laugh' as AddaMood,
    },
    {
      textBn: 'এই চাল দেখে তো চায়ের কাপ হাত থেকে পড়ে যাচ্ছিল—{card} নাকি ভাই?!',
      textEn: 'Almost dropped my teacup seeing that—is that really #{card}?!',
      mood: 'laugh' as AddaMood,
    },
  ],
  highCardStolenVictim: [
    {
      textBn: 'হায় হায় রে! আমার {card} কার্ডটাও {winCard} দিয়ে তুলে নিলি?! এ কেমন অবিচার!',
      textEn: 'Oh no! My #{card} just got eaten by #{winCard}?! That is pure heartbreak!',
      mood: 'angry' as AddaMood,
    },
    {
      textBn: 'বিশ্বাসই হচ্ছে না! {card} ফেলেও দানটা পেলাম না—{winCard} লুকিয়ে রেখেছিলি!',
      textEn: 'Unbelievable! Played #{card} and STILL lost to a hidden #{winCard}!',
      mood: 'sigh' as AddaMood,
    },
    {
      textBn: 'উফফ! মনে মনে ভেবেছিলাম {card} তো নিশ্চিত জিতবে—একদম কলিজায় লাগল রে!',
      textEn: 'Oof! Thought #{card} was a guaranteed trick—right in the feels!',
      mood: 'angry' as AddaMood,
    },
    {
      textBn: 'আরে ধুর! {card}-এর ওপর {winCard} বসিয়ে আমার সাজানো বাগান নষ্ট করে দিলি!',
      textEn: 'Aw come on! Slapping #{winCard} onto my #{card} ruined my whole plan!',
      mood: 'laugh' as AddaMood,
    },
    {
      textBn: 'কপালে শনি থাকলে {card} ফেলেও খালি হাতে ফিরতে হয়—বাহ রে ভাগ্য!',
      textEn: 'When luck turns sideways, even #{card} goes down to #{winCard}!',
      mood: 'sigh' as AddaMood,
    },
  ],
  highCardStolenTease: [
    {
      textBn: 'হাহাহা! {victim}-এর {card} কার্ডটাও {winner} {winCard} দিয়ে মেরে নিলো—মুখটা দেখো শুধু!',
      textEn: 'Hahaha! {winner} crushed {victim}’s #{card} with #{winCard}—look at that face!',
      mood: 'laugh' as AddaMood,
    },
    {
      textBn: 'ওরে সর্বনাশ! {victim}-এর শখের {card} আজ {winCard}-এর পেটে চলে গেল—হাহা!',
      textEn: 'Oh snap! {victim}’s prized #{card} just got swallowed by #{winCard}—haha!',
      mood: 'laugh' as AddaMood,
    },
    {
      textBn: 'কী দারুণ পাল্টা চাল! {card}-কে {winCard} দিয়ে উড়িয়ে দিলো {winner}!',
      textEn: 'What a counter-punch! {winner} blasted #{card} out with #{winCard}!',
      mood: 'laugh' as AddaMood,
    },
    {
      textBn: 'হাহা! {victim} তো ভেবেছিল {card} দিয়ে রাজত্ব করবে, {winner} এসে {winCard} বসিয়ে দিলো!',
      textEn: 'Haha! {victim} thought #{card} ruled the mat until {winner} dropped #{winCard}!',
      mood: 'laugh' as AddaMood,
    },
    {
      textBn: 'ভাই রে ভাই! {card} হেরে যাওয়াটা আসলেই আজকের সেরা কমেডি—হাহা!',
      textEn: 'Oh man! Watching #{card} lose is easily the best comedy of the night—haha!',
      mood: 'laugh' as AddaMood,
    },
  ],
  riskyBidMade: [
    {
      textBn: 'আমি রিস্কে {bid} বিড করেছিলাম, আলহামদুলিল্লাহ ঠিকই উঠে গেছে!',
      textEn: 'I took a risk bidding {bid}, and it actually landed cleanly!',
      mood: 'laugh' as AddaMood,
    },
    {
      textBn: 'সাহস করে রিস্কে বিড দিয়েছিলাম, দেখলি তো কেমন আরামে উঠে গেল—হাহা!',
      textEn: 'Went bold on a risky bid—look how smoothly that came home, haha!',
      mood: 'laugh' as AddaMood,
    },
    {
      textBn: 'সবাই ভাবছিল উঠবে না, কিন্তু রিস্কের {bid} বিডটা ঠিকই জিতে ছাড়লাম!',
      textEn: 'Everyone doubted it, yet I pulled off that risky {bid} bid anyway!',
      mood: 'smile' as AddaMood,
    },
  ],
  riskyBidMadeReply: [
    {
      textBn: 'বাহ দারুণ সাহস তো! রিস্ক নিয়ে এত সুন্দর বিড উঠিয়ে নিলি—হাহা!',
      textEn: 'What nerve! Pulling off a risky bid like that deserves applause—haha!',
      mood: 'laugh' as AddaMood,
    },
    {
      textBn: 'ভাগ্য আর বুদ্ধি দুটোই আজ তোর সাথে ছিল রে ভাই, একদম ফাটাফাটি!',
      textEn: 'Both luck and timing backed you up today—brilliant play!',
      mood: 'smile' as AddaMood,
    },
  ],
  roundMissedBidBlame: [
    {
      textBn: '{target}-এর জন্যই আমার বিড উঠল না! শেষ মুহূর্তে বড় কার্ড কেটে দিলি!',
      textEn: 'My bid fell short all because of {target}! Cut my trick right at the end!',
      mood: 'angry' as AddaMood,
    },
    {
      textBn: 'সব দোষ {target}-এর! তুই মাঝখানে না ঢুকলে আমার {bid} বিড অনায়াসেই উঠে যেত!',
      textEn: 'Blame {target}! If you had not jumped in, my {bid} bid was guaranteed!',
      mood: 'angry' as AddaMood,
    },
    {
      textBn: 'আরে {target}, তোর জন্যই তো {bid} বিডটা হাতছাড়া হয়ে গেল রে!',
      textEn: 'Come on {target}, because of you my {bid} bid just slipped away!',
      mood: 'sigh' as AddaMood,
    },
  ],
  roundBlameDefense: [
    {
      textBn: 'আরে এটাই তো খেলা রে ভাই! হাতে বড় কার্ড থাকলে কি ছেড়ে দেব নাকি?',
      textEn: 'Hey, that is the game! Should I throw away a winning card?!',
      mood: 'laugh' as AddaMood,
    },
    {
      textBn: 'হাহা! আরে এটাই তো দান ৩২-এর আসল মজা, রাগ করলে চলে নাকি!',
      textEn: 'Haha! That is the whole thrill of DAN 32—no point getting mad!',
      mood: 'smile' as AddaMood,
    },
    {
      textBn: 'দোষ আমার না ভাই, টেবিলে দান এলে কি কেউ না নেয়—হাহা!',
      textEn: 'Not my fault! Who passes up a free trick on the mat—haha!',
      mood: 'laugh' as AddaMood,
    },
  ],
  roundBlameTease: [
    {
      textBn: 'তোকে কে বলছে এত বেশি ({bid}) বিড দিতে? হিসাব ছাড়া বিড দিলে উঠাতে পারবি না তো!',
      textEn: 'Who told you to bid {bid}?! Overreach like that and you will never make it!',
      mood: 'laugh' as AddaMood,
    },
    {
      textBn: 'আরে {bid} বিড না চেয়ে একটু বুঝেশুনে ধরলেই তো উঠত, এখন অন্যকে দোষ দিয়ে লাভ কী—হাহা!',
      textEn: 'Should have stayed realistic instead of bidding {bid}—why blame others now, haha!',
      mood: 'laugh' as AddaMood,
    },
    {
      textBn: 'শখ করে {bid} বিড ধরে বসে আছিস, এখন উঠাতে না পেরে {target}-এর ঘাড়ে দোষ দিচ্ছিস!',
      textEn: 'You greedily bid {bid} yourself, and now {target} gets the blame—haha!',
      mood: 'laugh' as AddaMood,
    },
  ],
  midRoundBidHit: [
    {
      textBn: 'ব্যাস! আমার {bid} বিডের কোটা পূরণ—বাকি দানগুলো এবার আরামে খেলব!',
      textEn: 'Locked in! My {bid} bid is already safe—cruising from here!',
      mood: 'smile' as AddaMood,
    },
    {
      textBn: 'যাক, {bid} বিড তো উঠেই গেছে—এখন হাত একদম হালকা লাগছে!',
      textEn: 'Phew, made my {bid} bid already—feeling completely relaxed now!',
      mood: 'laugh' as AddaMood,
    },
  ],
  midRoundNeedTrick: [
    {
      textBn: 'ইশ, বিড পূরণ করতে আমার এখনো আর {need}টা দান লাগবে—হিসাব কষে খেলতে হবে!',
      textEn: 'Oof, still need {need} more trick to hit my bid—gotta play sharp!',
      mood: 'talk' as AddaMood,
    },
    {
      textBn: 'আর মাত্র {left}টা দান বাকি, এবার যেন কোনোভাবেই হাত ফসকে না যায়!',
      textEn: 'Only {left} tricks left—cannot let my bid slip now!',
      mood: 'talk' as AddaMood,
    },
  ],
  catVisitReact: [
    {
      textBn: 'আরে দেখো দেখো! জানালা দিয়ে দুষ্টু বিড়াল ঘরের ভেতর ঢুকে পড়েছে!',
      textEn: 'Whoa look! A cheeky cat just hopped in through the window!',
      mood: 'laugh' as AddaMood,
    },
    {
      textBn: 'হাহা, বিড়ালটাও মনে হচ্ছে আমাদের তাসের আড্ডা দেখতে চলে এসেছে!',
      textEn: 'Haha, looks like this kitty came by to watch our card game!',
      mood: 'smile' as AddaMood,
    },
    {
      textBn: 'ওই দেখো, বিড়ালটা ঘরের কোনা দিয়ে ঘুরছে—চা-বিস্কুটের দিকে নজর দিলো নাকি!',
      textEn: 'Look at that cat prowling by the mat—keep an eye on the snacks!',
      mood: 'laugh' as AddaMood,
    },
  ],
};

/**
 * 65 rich, unique Bengali Baithak stories & banter exchanges so friends never run out
 * of fresh stories, village memories, food humor, cricket comedy, and joyful laughter.
 */
export const ADDA_STORIES: AddaStoryBeat[][] = [
  [
    {
      seatOffset: 0,
      delayMs: 0,
      textBn: 'গত সপ্তাহে গ্রামের বারান্দায় কার্ড খেলতে বসেছিলাম, হঠাৎ এক বিড়াল ৩২ নম্বর কার্ড মুখে নিয়ে দৌড়!',
      textEn: 'Last week on the village veranda, a cat bolted off with card #32 in its mouth!',
      mood: 'talk',
      durationMs: 4200,
    },
    {
      seatOffset: 1,
      delayMs: 3600,
      textBn: 'হাহাহা! বিড়ালটাও নিশ্চয়ই বড় দান মারতে চাইছিল!',
      textEn: 'Hahaha! Even the cat wanted to win the biggest trick!',
      mood: 'laugh',
      durationMs: 3600,
    },
    {
      seatOffset: 2,
      delayMs: 6800,
      textBn: 'ওই জন্যই বলে, বাঘের চেয়ে বিড়াল কম চালাক নয়—হাহা!',
      textEn: 'That is why they say cats are cleverer than tigers—haha!',
      mood: 'laugh',
      durationMs: 3600,
    },
  ],
  [
    {
      seatOffset: 0,
      delayMs: 0,
      textBn: 'বাইরে ঝিরিঝিরি বৃষ্টি আর ঘরে গরম চা-সিঙ্গারা—এর চেয়ে ভালো বিকেল হয়?',
      textEn: 'Soft rain outside and hot tea with singaras inside—can any evening beat this?',
      mood: 'talk',
      durationMs: 4000,
    },
    {
      seatOffset: 1,
      delayMs: 3400,
      textBn: 'একদম ঠিক! সাথে চার বন্ধুর খুনসুটি আর হাসি-ঠাট্টা থাকলে তো কথাই নেই!',
      textEn: 'So true! Add four friends teasing and laughing together and it is perfection!',
      mood: 'laugh',
      durationMs: 3800,
    },
  ],
  [
    {
      seatOffset: 0,
      delayMs: 0,
      textBn: 'ছোটবেলায় দেখতাম বড়রা হ্যারিকেন জ্বালিয়ে রাতভর গল্প আর কার্ড নিয়ে বসতেন।',
      textEn: 'Growing up, elders would light lanterns and sit all night with cards and stories.',
      mood: 'talk',
      durationMs: 4100,
    },
    {
      seatOffset: 2,
      delayMs: 3500,
      textBn: 'হাহা, আর হার-জিতের চেয়ে গল্পগুজব আর চায়ের কাপই থাকত আসল আকর্ষণ!',
      textEn: 'Haha, and the gossip and cups of tea always mattered more than winning!',
      mood: 'laugh',
      durationMs: 3700,
    },
  ],
  [
    {
      seatOffset: 0,
      delayMs: 0,
      textBn: 'গত পরশু আমাদের মামা খুব ভাব নিয়ে বলল—দেখো আমি চোখ বন্ধ করেই জিতবো!',
      textEn: 'Two days ago my uncle boasted—watch me win with my eyes closed!',
      mood: 'talk',
      durationMs: 4100,
    },
    {
      seatOffset: 1,
      delayMs: 3500,
      textBn: 'তারপর কী হলো? প্রথম দানেই ২ নম্বর কার্ড ছেড়ে বসে রইল নাকি?',
      textEn: 'What happened next? Did he drop the #2 card on trick one?',
      mood: 'smile',
      durationMs: 3700,
    },
    {
      seatOffset: 0,
      delayMs: 6800,
      textBn: 'হাহাহা, ঠিক ধরেছ! লজ্জায় চা ফেলে দৌড়ে পালাল মামা!',
      textEn: 'Hahaha, spot on! He left his tea behind and ran off laughing!',
      mood: 'laugh',
      durationMs: 3600,
    },
  ],
  [
    {
      seatOffset: 0,
      delayMs: 0,
      textBn: 'বর্ষার দিনে গরম খিচুড়ি আর ইলিশ ভাজা—নাম শুনলেই তো পেট ডেকে ওঠে!',
      textEn: 'Hot khichuri and fried Hilsa on a rainy day—just hearing it makes me hungry!',
      mood: 'smile',
      durationMs: 4000,
    },
    {
      seatOffset: 2,
      delayMs: 3400,
      textBn: 'সাথে একটু আচার আর ডিম ভাজা না হলে কি চলে ভাই?',
      textEn: 'How can you skip tangy pickle and an omelette on the side?',
      mood: 'talk',
      durationMs: 3600,
    },
    {
      seatOffset: 1,
      delayMs: 6600,
      textBn: 'হাহা, খেলা থামিয়ে এখনই রান্নাঘরে যাওয়ার প্ল্যান হচ্ছে দেখছি!',
      textEn: 'Haha, looks like you are plotting a kitchen raid mid-game!',
      mood: 'laugh',
      durationMs: 3600,
    },
  ],
  [
    {
      seatOffset: 0,
      delayMs: 0,
      textBn: 'স্কুলের মাঠে একবার ছক্কা মেরেছিলাম, বল গিয়ে পড়ল পাশের বাড়ির আচারের বয়ামে!',
      textEn: 'Once I hit a six in street cricket and the ball landed in the neighbor’s pickle jar!',
      mood: 'talk',
      durationMs: 4200,
    },
    {
      seatOffset: 1,
      delayMs: 3600,
      textBn: 'হাহাহা! তারপর বোলার বল ধরার বদলে তেঁতুলের আচার খেতে ব্যস্ত!',
      textEn: 'Hahaha! Then the bowler got busy eating tamarind pickle instead of catching!',
      mood: 'laugh',
      durationMs: 3800,
    },
  ],
  [
    {
      seatOffset: 0,
      delayMs: 0,
      textBn: 'একবার লোডশেডিংয়ের রাতে টিনের চালে ধুপ করে শব্দ! সবাই তো ভূত ভেবে লাফ!',
      textEn: 'One blackout night something thumped on the tin roof—everyone jumped thinking it was a ghost!',
      mood: 'talk',
      durationMs: 4200,
    },
    {
      seatOffset: 2,
      delayMs: 3600,
      textBn: 'টর্চ জ্বালিয়ে দেখি পাকা আম পড়ে গড়াগড়ি খাচ্ছে—হাহাহা!',
      textEn: 'Shined the flashlight and saw a ripe mango rolling around—hahaha!',
      mood: 'laugh',
      durationMs: 3600,
    },
    {
      seatOffset: 1,
      delayMs: 6800,
      textBn: 'ভূত তাড়িয়ে শেষে আম-মুড়ি মেখে দারুণ পার্টি হয়েছিল নিশ্চয়ই!',
      textEn: 'Chased away the ghost and ended up having a mango-muri feast!',
      mood: 'smile',
      durationMs: 3600,
    },
  ],
  [
    {
      seatOffset: 0,
      delayMs: 0,
      textBn: 'এক বন্ধু ঝালমুড়িওয়ালাকে বলেছিল—"মামা, একদম কম ঝাল দিও।"',
      textEn: 'A friend once told the jhalmuri vendor—"Uncle, go super light on the chili."',
      mood: 'talk',
      durationMs: 4000,
    },
    {
      seatOffset: 1,
      delayMs: 3400,
      textBn: 'মামা হেসে এমন বোম্বাই মরিচ মাখল, যে এক লোকমা খেয়েই কানে ধোঁয়া—হাহা!',
      textEn: 'Uncle smiled and mixed Nagamori chili so hot his ears steamed—haha!',
      mood: 'laugh',
      durationMs: 4000,
    },
  ],
  [
    {
      seatOffset: 0,
      delayMs: 0,
      textBn: 'আমাদের পুরোনো সিলিং ফ্যানটা এমন আওয়াজ করে, মনে হয় হেলিকপ্টার উড়তেছে!',
      textEn: 'Our old ceiling fan rattles so loudly it sounds like a helicopter taking off!',
      mood: 'talk',
      durationMs: 4000,
    },
    {
      seatOffset: 2,
      delayMs: 3400,
      textBn: 'হাহা, বাতাস কম দিলেও মিউজিক কিন্তু ফ্রি দেয় সারাদিন!',
      textEn: 'Haha, maybe less breeze, but free rhythm music all afternoon!',
      mood: 'laugh',
      durationMs: 3600,
    },
  ],
  [
    {
      seatOffset: 0,
      delayMs: 0,
      textBn: 'ট্রেনের জানালার ধারে বসে মাটির ভাঁড়ে চা খেয়েছ কখনো? সে কী যে স্বাদ!',
      textEn: 'Ever had clay-cup tea by a train window? Nothing tastes quite like it!',
      mood: 'smile',
      durationMs: 4000,
    },
    {
      seatOffset: 1,
      delayMs: 3400,
      textBn: 'একবার তো ট্রেন ছেড়ে দিল, আর চা-ওয়ালা দৌড়াতে দৌড়াতে খুচরো টাকা ফিরিয়ে দিল—হাহা!',
      textEn: 'Once the train started moving and the tea seller sprinted to hand back change—haha!',
      mood: 'laugh',
      durationMs: 4000,
    },
  ],
  [
    {
      seatOffset: 0,
      delayMs: 0,
      textBn: 'মেহমান এলে তাড়াহুড়োয় চায়ের কাপে চিনির বদলে লবণ দেওয়ার গল্প শুনেছ?',
      textEn: 'Ever heard of putting salt instead of sugar in guest tea during a rush?',
      mood: 'talk',
      durationMs: 4000,
    },
    {
      seatOffset: 2,
      delayMs: 3400,
      textBn: 'হাহাহা! মেহমান ভদ্রতা করে বলে—"চা-টা দারুণ নোনতা হয়েছে বাবা!"',
      textEn: 'Hahaha! And the polite guest says—"Such wonderfully savory tea!"',
      mood: 'laugh',
      durationMs: 3800,
    },
  ],
  [
    {
      seatOffset: 0,
      delayMs: 0,
      textBn: 'বিয়েবাড়ির দাওয়াতে গিয়ে রসগোল্লা খাওয়ার কম্পিটিশন হয়েছিল একবার!',
      textEn: 'Once at a wedding feast we held an impromptu rosogolla eating contest!',
      mood: 'talk',
      durationMs: 4000,
    },
    {
      seatOffset: 1,
      delayMs: 3400,
      textBn: '১৪টা রসগোল্লা খেয়ে শেষে বলে—"ভাই, আরেকটা চামচ দাও, একটু টেস্ট করে দেখি!" হাহা!',
      textEn: 'After 14 rosogollas someone goes—"Pass a spoon, let me taste one more!" Haha!',
      mood: 'laugh',
      durationMs: 4100,
    },
  ],
  [
    {
      seatOffset: 0,
      delayMs: 0,
      textBn: 'গতবার কার্ড শাফল করতে গিয়ে বাবু ভাইয়ের হাত থেকে অর্ধেক কার্ড টেবিলের নিচে!',
      textEn: 'Last time while shuffling, half of Babu’s deck flew straight under the table!',
      mood: 'talk',
      durationMs: 4000,
    },
    {
      seatOffset: 2,
      delayMs: 3400,
      textBn: 'হাহাহা! সবার হাতের বদলে সেদিন মাটির পাটিকেই কার্ড বিলি করে দিয়েছিল!',
      textEn: 'Hahaha! Instead of dealing to us, he dealt half the deck to the floor mat!',
      mood: 'laugh',
      durationMs: 4000,
    },
  ],
  [
    {
      seatOffset: 0,
      delayMs: 0,
      textBn: 'ঢাকার রিকশার টুংটাং ঘণ্টা আর বিকেলের হালকা হাওয়া—একদম আলাদা নেশা আছে!',
      textEn: 'Dhaka rickshaw bells chiming in the afternoon breeze—has its own kind of charm!',
      mood: 'smile',
      durationMs: 4000,
    },
    {
      seatOffset: 1,
      delayMs: 3400,
      textBn: 'হ্যাঁ, আর গলির মোড়ের টং দোকানে পাঁচ মিনিটের আড্ডা কখন যে দুই ঘণ্টা হয়ে যায়—হাহা!',
      textEn: 'Yes, and a 5-minute corner-stall chat turns into two hours before you know it—haha!',
      mood: 'laugh',
      durationMs: 4100,
    },
  ],
  [
    {
      seatOffset: 0,
      delayMs: 0,
      textBn: 'দেখেছ, যেই হাতে ভালো কার্ড আসে, ওমনি কেমন সাধু সেজে চুপচাপ বসে থাকে!',
      textEn: 'Notice how whoever gets great cards suddenly sits still like an innocent saint!',
      mood: 'talk',
      durationMs: 4000,
    },
    {
      seatOffset: 2,
      delayMs: 3400,
      textBn: 'হাহাহা! মুখ দেখে বোঝাই যায়—পকেটে নিশ্চয়ই ৩০ আর ৩১ লুকিয়ে রেখেছে!',
      textEn: 'Hahaha! You can tell right away—definitely hiding the 30 and 31!',
      mood: 'laugh',
      durationMs: 3800,
    },
  ],
  [
    {
      seatOffset: 0,
      delayMs: 0,
      textBn: 'পাশের ঘর থেকে চাচি ডাকছেন—"তোদের হাসাহাসি তো রাস্তার মোড় থেকেও শোনা যাচ্ছে!"',
      textEn: 'Auntie called from inside—"Your laughter can be heard all the way down the street!"',
      mood: 'smile',
      durationMs: 4100,
    },
    {
      seatOffset: 1,
      delayMs: 3500,
      textBn: 'হাহা! আড্ডায় প্রাণখোলা হাসি না থাকলে কি বাংলার আসর জমে?',
      textEn: 'Haha! What is a Bengali gathering without hearty laughter?',
      mood: 'laugh',
      durationMs: 3600,
    },
  ],
  [
    {
      seatOffset: 0,
      delayMs: 0,
      textBn: 'মনে আছে একবার শেষ রাউন্ডে ১ পয়েন্টের জন্য জিতে সবাই মিষ্টি খেয়েছিলাম?',
      textEn: 'Remember when we won the last round by 1 point and celebrated with sweets?',
      mood: 'smile',
      durationMs: 4000,
    },
    {
      seatOffset: 2,
      delayMs: 3400,
      textBn: 'হাহা, আজকেও যদি তেমন টানটান লড়াই হয় তাহলে দারুণ মজা হবে!',
      textEn: 'Haha, if today ends in a thriller like that, it will be awesome!',
      mood: 'laugh',
      durationMs: 3700,
    },
  ],
  [
    {
      seatOffset: 0,
      delayMs: 0,
      textBn: 'ছোটবেলায় ঈদের সালামি পেয়েই সবাই মিলে চলে যেতাম ঘুড়ি আর জিলাপি কিনতে!',
      textEn: 'Back in childhood, as soon as we got Eid salami we ran to buy kites and hot jilapis!',
      mood: 'smile',
      durationMs: 4100,
    },
    {
      seatOffset: 1,
      delayMs: 3500,
      textBn: 'হাহা, তারপর ছাদে উঠে সুতো কাটা আর জিলাপি খাওয়া—দিনগুলো কী সুন্দর ছিল!',
      textEn: 'Haha, flying kites on the rooftop and munching jilapis—those days were golden!',
      mood: 'laugh',
      durationMs: 3800,
    },
  ],
  // 47 brand-new hilarious everyday Bangladeshi Baithak stories
  [
    {
      seatOffset: 0,
      delayMs: 0,
      textBn: 'গত ঈদে সেলুনে গিয়ে বললাম—"ভাই, সাইড ছোট করে ওপরে ঠিক রাখবেন।"',
      textEn: 'Last Eid at the barber I said—"Trim the sides short and leave the top neat."',
      mood: 'talk',
      durationMs: 4000,
    },
    {
      seatOffset: 1,
      delayMs: 3400,
      textBn: 'তারপর চোখ খুলে দেখিস চুল আর অবশিষ্ট নেই—একদম আর্মি কাট—হাহা!',
      textEn: 'Then you opened your eyes and all your hair was gone—full buzz cut—haha!',
      mood: 'laugh',
      durationMs: 3800,
    },
    {
      seatOffset: 2,
      delayMs: 6800,
      textBn: 'হাহাহা! তারপর তিন সপ্তাহ বাসা থেকে টুপি পরে বের হতে হয়েছিল নির্ঘাত!',
      textEn: 'Hahaha! Had to wear a cap outside for three straight weeks after that!',
      mood: 'laugh',
      durationMs: 3700,
    },
  ],
  [
    {
      seatOffset: 0,
      delayMs: 0,
      textBn: 'একবার ফুচকা খেতে গিয়ে আমরা বাজি ধরলাম—কে ঝাল ছাড়া না খেয়ে টক পানি দু’বাটি খেতে পারে!',
      textEn: 'Once at a fuchka stall we bet who could finish two bowls of spicy tamarind water!',
      mood: 'talk',
      durationMs: 4100,
    },
    {
      seatOffset: 2,
      delayMs: 3500,
      textBn: 'দ্বিতীয় বাটি শেষ করে দেখি সবার নাক-চোখ দিয়ে নদী বয়ে গেছে—হাহাহা!',
      textEn: 'By the second bowl everyone’s eyes and noses were leaking rivers—hahaha!',
      mood: 'laugh',
      durationMs: 3800,
    },
  ],
  [
    {
      seatOffset: 0,
      delayMs: 0,
      textBn: 'আমার ছোট ভাই পরীক্ষা দিয়ে বের হয়ে বলল—"দাদা, প্রশ্ন তো দারুণ কমন পড়েছে!"',
      textEn: 'My younger brother walked out of his exam saying—"Bro, every question was from my notes!"',
      mood: 'talk',
      durationMs: 4100,
    },
    {
      seatOffset: 1,
      delayMs: 3500,
      textBn: 'পরে বাসায় এসে দেখল উল্টো পাতার বাকি ২০ নম্বর প্রশ্ন চোখেই পড়েনি—হাহা!',
      textEn: 'Got home and realized he completely missed the 20-mark questions on the back page—haha!',
      mood: 'laugh',
      durationMs: 4000,
    },
  ],
  [
    {
      seatOffset: 0,
      delayMs: 0,
      textBn: 'নৌকায় পদ্মা পার হওয়ার সময় একবার বাতাসে আমাদের সবার কলা আর চিপস নদীতে!',
      textEn: 'Crossing the Padma by boat once, a gust blew all our chips straight into the river!',
      mood: 'talk',
      durationMs: 4000,
    },
    {
      seatOffset: 2,
      delayMs: 3400,
      textBn: 'হাহা, সেদিন মাছগুলোরই বোধহয় দারুণ পিকনিক হয়েছিল আমাদের খরচে!',
      textEn: 'Haha, guess the river fish got a deluxe snack picnic on our tab!',
      mood: 'laugh',
      durationMs: 3800,
    },
  ],
  [
    {
      seatOffset: 0,
      delayMs: 0,
      textBn: 'কাচ্চি বিরিয়ানিতে আলু থাকা উচিত নাকি শুধু মাংস—এই নিয়ে আমাদের মেসে ২ ঘণ্টা তর্ক হয়েছিল!',
      textEn: 'In our hostel we once debated for 2 hours whether kacchi needs potatoes or just meat!',
      mood: 'smile',
      durationMs: 4200,
    },
    {
      seatOffset: 1,
      delayMs: 3600,
      textBn: 'আরে ভাই, কাচ্চিতে আলু ছাড়া তো বিয়েই অসম্পূর্ণ—কী বলো সবাই?',
      textEn: 'Hey, kacchi without soft spiced potato feels incomplete—right, everyone?',
      mood: 'laugh',
      durationMs: 3800,
    },
    {
      seatOffset: 2,
      delayMs: 7000,
      textBn: 'তর্ক থামানোর উপায় একটাই—এখনই এক প্লেট অর্ডার দাও—হাহাহা!',
      textEn: 'Only one way to settle it—order a plate right now—hahaha!',
      mood: 'laugh',
      durationMs: 3600,
    },
  ],
  [
    {
      seatOffset: 0,
      delayMs: 0,
      textBn: 'আমাদের পাড়ার রফিক চাচা প্রতিদিন গল্প শোনায়—সে নাকি খালি হাতে ৫ কেজির রুই ধরেছে!',
      textEn: 'Our neighbor Rafiq Uncle brags daily that he caught a 5-kg Rui fish bare-handed!',
      mood: 'talk',
      durationMs: 4100,
    },
    {
      seatOffset: 1,
      delayMs: 3500,
      textBn: 'হাহা, প্রতি মাসে মাছের ওজন ২ কেজি করে বাড়তে বাড়তে এখন বোধহয় তিমি হয়ে গেছে!',
      textEn: 'Haha, that fish gains 2 kilos every retelling—must be a whale by now!',
      mood: 'laugh',
      durationMs: 3900,
    },
  ],
  [
    {
      seatOffset: 0,
      delayMs: 0,
      textBn: 'শীতের সকালে গরম ভাপা পিঠা আর খেজুরের গুড়—ভেবেই যেন শীত ফিরে এলো!',
      textEn: 'Winter morning steaming bhapa pitha with date palm jaggery—just thinking of it gives chills!',
      mood: 'smile',
      durationMs: 4100,
    },
    {
      seatOffset: 2,
      delayMs: 3500,
      textBn: 'সাথে কুয়াশা ঢাকা মাঠে এক কাপ ধোঁয়া ওঠা লাল চা—উফফ অসাধারণ!',
      textEn: 'Plus a steaming cup of red tea in a misty field—simply unmatched!',
      mood: 'smile',
      durationMs: 3700,
    },
  ],
  [
    {
      seatOffset: 0,
      delayMs: 0,
      textBn: 'গত মাসে বাজার করতে গিয়ে লিস্ট দেখে কিনলাম সবই, শেষে টমেটো নিতে গিয়ে আনলাম আলু!',
      textEn: 'Last month at the bazaar I checked my list twice, yet came home with potatoes instead of tomatoes!',
      mood: 'talk',
      durationMs: 4200,
    },
    {
      seatOffset: 1,
      delayMs: 3600,
      textBn: 'হাহা, আর বাসায় ঢুকেই আম্মার প্রশ্নের সামনে কার্ডের মতো চুপচাপ দাঁড়িয়ে রইলে!',
      textEn: 'Haha, and stood silent like a face-down card in front of Mom’s interrogation!',
      mood: 'laugh',
      durationMs: 3800,
    },
  ],
  [
    {
      seatOffset: 0,
      delayMs: 0,
      textBn: 'একবার বৃষ্টির মধ্যে ছাতা খুলে হাঁটছি, হঠাৎ দমকা হাওয়ায় ছাতা উল্টে ফুলদানি হয়ে গেল!',
      textEn: 'Walking in the rain once, a sudden gust flipped my umbrella inside out like a flower vase!',
      mood: 'talk',
      durationMs: 4100,
    },
    {
      seatOffset: 2,
      delayMs: 3500,
      textBn: 'হাহাহা! রাস্তার মানুষজন ভিজা কাকের মতো ছাতা দেখে হাসতে হাসতে শেষ!',
      textEn: 'Hahaha! Everyone on the street burst out laughing at that inverted umbrella!',
      mood: 'laugh',
      durationMs: 3800,
    },
  ],
  [
    {
      seatOffset: 0,
      delayMs: 0,
      textBn: 'হোস্টেলে থাকতে রাত ২টার সময় খিদে পেলে আমরা টর্চ জ্বালিয়ে ম্যাগি রান্না করতাম!',
      textEn: 'Back in hostel nights at 2 AM, we used to cook noodles by flashlight!',
      mood: 'smile',
      durationMs: 4000,
    },
    {
      seatOffset: 1,
      delayMs: 3400,
      textBn: 'আর হোস্টেল সুপারের পায়ের শব্দ পেলেই কেটলি খাটের নিচে লুকিয়ে ফেলতাম—হাহা!',
      textEn: 'And hid the electric kettle under the bed at the sound of the warden’s footsteps—haha!',
      mood: 'laugh',
      durationMs: 3900,
    },
  ],
  [
    {
      seatOffset: 0,
      delayMs: 0,
      textBn: 'বাসের কন্ডাক্টরের সাথে ১০ টাকা ভাড়া নিয়ে একবার আমাদের বন্ধু আধা ঘণ্টা তর্ক করল!',
      textEn: 'Our friend once argued with a bus conductor for half an hour over a 10-taka fare!',
      mood: 'talk',
      durationMs: 4100,
    },
    {
      seatOffset: 2,
      delayMs: 3500,
      textBn: 'শেষে নেমে গিয়ে সেই খুশিতে ৫০ টাকার চানাচুর কিনে খেয়েছে—হাহাহা!',
      textEn: 'Got off the bus and celebrated his victory by spending 50 taka on chanachur—hahaha!',
      mood: 'laugh',
      durationMs: 3900,
    },
  ],
  [
    {
      seatOffset: 0,
      delayMs: 0,
      textBn: 'সকালে অ্যালার্ম দিয়ে রাখি ৭টায় উঠবো বলে—উঠে দেখি ঘড়িতে বাজে ১১টা!',
      textEn: 'I set five alarms to wake up at 7 AM—wake up to see the clock sitting at 11 AM!',
      mood: 'sigh',
      durationMs: 4000,
    },
    {
      seatOffset: 1,
      delayMs: 3400,
      textBn: 'হাহা, ঘুমের মধ্যে নিজেই অ্যালার্ম অফ করে দিয়ে আবার দোষ দিই ফোনটাকে!',
      textEn: 'Haha, I turn off the alarm in my sleep and then blame the phone battery!',
      mood: 'laugh',
      durationMs: 3900,
    },
  ],
  [
    {
      seatOffset: 0,
      delayMs: 0,
      textBn: 'একবার গ্রামের পুকুরে সাঁতার কাটতে নেমে বন্ধু চিৎকার দিল—"কুমির, কুমির!"',
      textEn: 'Swimming in the village pond once, a friend yelled—"Crocodile! Crocodile!"',
      mood: 'talk',
      durationMs: 4000,
    },
    {
      seatOffset: 2,
      delayMs: 3400,
      textBn: 'সবাই ঝাঁপ দিয়ে পাড়ে উঠে দেখি একটা কলাগাছের মোথা ভাসছে—হাহাহা!',
      textEn: 'Everyone scrambled onto the bank only to see a floating banana trunk—hahaha!',
      mood: 'laugh',
      durationMs: 3900,
    },
  ],
  [
    {
      seatOffset: 0,
      delayMs: 0,
      textBn: 'আমাদের এক কাজিন নতুন বাইক কিনে গলিতে হর্ন বাজাতে বাজাতে সবার ঘুম হারাম করে দিয়েছে!',
      textEn: 'A cousin bought a new motorbike and keeps honking down the alley waking everyone up!',
      mood: 'talk',
      durationMs: 4100,
    },
    {
      seatOffset: 1,
      delayMs: 3500,
      textBn: 'হাহা, দুই দিন পর তেলের দাম দেখে এখন গলি দিয়ে হাঁটতে শুরু করেছে শুনলাম!',
      textEn: 'Haha, heard after checking fuel prices two days later he is walking down the alley now!',
      mood: 'laugh',
      durationMs: 4000,
    },
  ],
  [
    {
      seatOffset: 0,
      delayMs: 0,
      textBn: 'রাতের বেলা কারেন্ট গেলে ছাদে উঠে তারার নিচে গান গাওয়ার দিনগুলো এখনো মনে পড়ে।',
      textEn: 'Still miss those blackout nights singing up on the rooftop under the stars.',
      mood: 'smile',
      durationMs: 4100,
    },
    {
      seatOffset: 2,
      delayMs: 3500,
      textBn: 'হ্যাঁ, কারো গলা বেসুরো হলেও হাততালিতে কোনো কমতি ছিল না তখন!',
      textEn: 'Yeah, even if someone sang out of tune, there was zero shortage of applause!',
      mood: 'laugh',
      durationMs: 3800,
    },
  ],
  [
    {
      seatOffset: 0,
      delayMs: 0,
      textBn: 'ফোনের চার্জ ১% দেখলেই মনে হয়—একটা অলিম্পিক দৌড় শুরু করতে হবে চার্জার খুঁজতে!',
      textEn: 'The moment phone battery hits 1%, it triggers an Olympic sprint for the charger!',
      mood: 'laugh',
      durationMs: 4000,
    },
    {
      seatOffset: 1,
      delayMs: 3400,
      textBn: 'আর চার্জারে লাগিয়েই দেখি সুইচ অন করতে ভুলে গেছিলাম—হাহাহা!',
      textEn: 'And after plugging it in, realizing I forgot to flip the wall switch—hahaha!',
      mood: 'laugh',
      durationMs: 3800,
    },
  ],
  [
    {
      seatOffset: 0,
      delayMs: 0,
      textBn: 'গরমকালে দুপুরে কচি ডাবের পানি আর একটু বিটলবণ—স্বর্গীয় শান্তি ভাই!',
      textEn: 'Fresh tender coconut water with a pinch of black salt on a hot noon—pure bliss!',
      mood: 'smile',
      durationMs: 4000,
    },
    {
      seatOffset: 2,
      delayMs: 3400,
      textBn: 'খেয়ে নিয়ে এরপর একটা কাঁঠালের কোয়া পেলে তো আর দুপুরেই ঘুম চলে আসে—হাহা!',
      textEn: 'Follow that up with sweet jackfruit and an afternoon nap becomes mandatory—haha!',
      mood: 'laugh',
      durationMs: 3900,
    },
  ],
  [
    {
      seatOffset: 0,
      delayMs: 0,
      textBn: 'ক্লাসের মধ্যে পেছনের বেঞ্চে বসে আমরা খাতায় কাটাকুটি খেলতাম মনে আছে?',
      textEn: 'Remember playing tic-tac-toe in the back of notebooks during boring lectures?',
      mood: 'smile',
      durationMs: 4000,
    },
    {
      seatOffset: 1,
      delayMs: 3400,
      textBn: 'হাহা, আর স্যার ঘুরতেই এমনভাবে পাতা ওল্টাতাম যেন একনিষ্ঠ ছাত্র!',
      textEn: 'Haha, and flipping the page the second the teacher turned like a model student!',
      mood: 'laugh',
      durationMs: 3900,
    },
  ],
  [
    {
      seatOffset: 0,
      delayMs: 0,
      textBn: 'বন্ধুদের সাথে একবার কক্সবাজার গিয়ে আমরা সূর্যোদয় দেখতে গিয়ে ভোর ৫টায় ঘুমিয়ে পড়েছিলাম!',
      textEn: 'On a Cox’s Bazar trip to catch sunrise, all of us fell asleep right on the beach at 5 AM!',
      mood: 'talk',
      durationMs: 4200,
    },
    {
      seatOffset: 2,
      delayMs: 3600,
      textBn: 'উঠে দেখি দুপুর ১২টা—সূর্য মাথার ওপর দাঁড়িয়ে হাসছে আমাদের দিকে—হাহাহা!',
      textEn: 'Woke up at noon with the sun sitting directly overhead laughing at us—hahaha!',
      mood: 'laugh',
      durationMs: 3900,
    },
  ],
  [
    {
      seatOffset: 0,
      delayMs: 0,
      textBn: 'চায়ের টং দোকানে বসে দেশের রাজনীতি থেকে বিশ্বকাপ ক্রিকেট—সবকিছুর সমাধান আমরাই দিই!',
      textEn: 'At the roadside tea stall, we solve everything from national politics to World Cup tactics!',
      mood: 'smile',
      durationMs: 4200,
    },
    {
      seatOffset: 1,
      delayMs: 3600,
      textBn: 'হাহা, অথচ নিজের ঘরের ফিউজটা সারাতে বললে ইলেকট্রিশিয়ান ডেকে আনি!',
      textEn: 'Haha, yet when a fuse blows at home, we call an electrician immediately!',
      mood: 'laugh',
      durationMs: 3800,
    },
  ],
  [
    {
      seatOffset: 0,
      delayMs: 0,
      textBn: 'পাড়ার চাচা একবার ডায়েট শুরু করলেন—সারাদিন শুধু সালাদ আর গাজর খান!',
      textEn: 'A neighborhood uncle started a strict diet—eating only salad and carrots all day!',
      mood: 'talk',
      durationMs: 4000,
    },
    {
      seatOffset: 2,
      delayMs: 3400,
      textBn: 'রাত ১টার সময় দেখি লুকিয়ে লুকিয়ে গরুর তেহারি সাঁটাচ্ছে—হাহাহা!',
      textEn: 'Caught him sneaking beef tehari in the kitchen at 1 AM—hahaha!',
      mood: 'laugh',
      durationMs: 3800,
    },
  ],
  [
    {
      seatOffset: 0,
      delayMs: 0,
      textBn: 'কার্ড খেলতে বসলে পাশের জন পেছন থেকে উঁকি দিয়ে বলে—"আরে এই কার্ডটা মারো!"',
      textEn: 'Whenever someone peeks over your shoulder during cards and whispers—"Play that card!"',
      mood: 'talk',
      durationMs: 4100,
    },
    {
      seatOffset: 1,
      delayMs: 3500,
      textBn: 'আর ভুল হলে সবার আগে সেই-ই সরে যায়—"আমি তো শুধু দেখতেছিলাম!" হাহা!',
      textEn: 'And if it loses, they vanish first—"Hey, I was only watching!" Haha!',
      mood: 'laugh',
      durationMs: 3900,
    },
  ],
  [
    {
      seatOffset: 0,
      delayMs: 0,
      textBn: 'গত বৈশাখী মেলায় গিয়ে বড় চশমা পরে সবাই খুব ভাব নিয়ে ছবি তুললাম।',
      textEn: 'At the Boishakhi fair we all put on oversized sunglasses and posed like movie stars.',
      mood: 'smile',
      durationMs: 4000,
    },
    {
      seatOffset: 2,
      delayMs: 3400,
      textBn: 'বাসায় গিয়ে দেখি ক্যামেরায় ভিডিও মোড অন ছিল, ৩ মিনিট শুধু আমাদের হাঁটা রেকর্ড হয়েছে—হাহা!',
      textEn: 'Got home and saw it was on video mode—3 minutes of awkward walking instead of photos—haha!',
      mood: 'laugh',
      durationMs: 4200,
    },
  ],
  [
    {
      seatOffset: 0,
      delayMs: 0,
      textBn: 'একদিন জ্যামে বসে থাকতে থাকতে আমাদের সামনেই এক রিকশাওয়ালা ঘুম লাগিয়ে দিয়েছে!',
      textEn: 'Stuck in Dhaka traffic once, a rickshaw puller right ahead fell fast asleep waiting!',
      mood: 'talk',
      durationMs: 4100,
    },
    {
      seatOffset: 1,
      delayMs: 3500,
      textBn: 'হাহা, সিগন্যাল ছাড়ার পর পেছন থেকে হর্ন শুনে ধড়ফড় করে জাগল বেচারা!',
      textEn: 'Haha, only woke up startled when ten horns blasted after the green light!',
      mood: 'laugh',
      durationMs: 3900,
    },
  ],
  [
    {
      seatOffset: 0,
      delayMs: 0,
      textBn: 'বন্ধু একবার রান্না করবে বলে ইউটিউব দেখে চুলায় কড়াই বসাল।',
      textEn: 'A friend decided to cook once and put a pan on the stove watching YouTube.',
      mood: 'talk',
      durationMs: 3900,
    },
    {
      seatOffset: 2,
      delayMs: 3300,
      textBn: 'পেঁয়াজ কাটতে গিয়ে চোখ মুছতে মুছতে তেল পুড়ে ধোঁয়ায় অ্যালার্ম বেজে উঠল—হাহা!',
      textEn: 'Got teary chopping onions, burned the oil, and set off every smoke alarm—haha!',
      mood: 'laugh',
      durationMs: 4000,
    },
    {
      seatOffset: 1,
      delayMs: 6800,
      textBn: 'শেষে হোটেল থেকে পরোটা-ভাজি এনে বলে—"কেমন রান্না করেছি?" হাহাহা!',
      textEn: 'Finally ordered parathas from the corner hotel and asked—"How is my cooking?" Hahaha!',
      mood: 'laugh',
      durationMs: 3900,
    },
  ],
  [
    {
      seatOffset: 0,
      delayMs: 0,
      textBn: 'শীতে লেপের ভেতর একবার ঢুকলে মনে হয় দুনিয়ার কোনো কাজই আর জরুরি না!',
      textEn: 'Once you snuggle under a heavy winter quilt, no chore in the universe feels urgent!',
      mood: 'smile',
      durationMs: 4000,
    },
    {
      seatOffset: 1,
      delayMs: 3400,
      textBn: 'হাহা, এমনকি গ্লাস ভর্তি পানি আনতেও মনে হয় আরেকজনকে ভাড়া করি!',
      textEn: 'Haha, even getting a glass of water feels like a job for a hired assistant!',
      mood: 'laugh',
      durationMs: 3900,
    },
  ],
  [
    {
      seatOffset: 0,
      delayMs: 0,
      textBn: 'আমাদের এক স্যার ক্লাসে ঢুকেই বলতেন—"আজ কোনো পড়া নয়, খালি গল্প!"',
      textEn: 'One teacher used to walk into class saying—"No lessons today, only stories!"',
      mood: 'smile',
      durationMs: 4000,
    },
    {
      seatOffset: 2,
      delayMs: 3400,
      textBn: 'তারপর এমন মজার গল্পের ভেতরেই পুরো অধ্যায় পড়িয়ে দিতেন—বুঝতেই পারতাম না!',
      textEn: 'Then he would sneak the whole chapter into those funny stories before we even noticed!',
      mood: 'laugh',
      durationMs: 4000,
    },
  ],
  [
    {
      seatOffset: 0,
      delayMs: 0,
      textBn: 'রিকশাওয়ালাকে বললাম—"মামা, মামার বাড়ি মোড় যাবো।" মামা বলে—"ভাড়া ৬০ টাকা।"',
      textEn: 'Told the rickshaw puller—"Take me to Uncle’s corner." He replies—"60 taka."',
      mood: 'talk',
      durationMs: 4000,
    },
    {
      seatOffset: 1,
      delayMs: 3400,
      textBn: 'আমি বললাম—"২০ টাকায় যাবেন?" মামা হেসে বলে—"আপনিই বরং ওঠেন, আমি বসি!" হাহা!',
      textEn: 'I offered 20 taka. He laughed—"You hop up and pedal, I will sit in the back!" Haha!',
      mood: 'laugh',
      durationMs: 4100,
    },
  ],
  [
    {
      seatOffset: 0,
      delayMs: 0,
      textBn: 'গ্রামে দাদুবাড়ি গেলে পাকা কাঁঠাল আর মধুর মতো আম খাওয়া ছাড়া আর কোনো কাজ থাকত না।',
      textEn: 'Visiting Grandpa’s village meant zero work except eating ripe jackfruit and sweet mangoes.',
      mood: 'smile',
      durationMs: 4100,
    },
    {
      seatOffset: 2,
      delayMs: 3500,
      textBn: 'আর বিকেলে খালের পাড়ে বসে বরশি নিয়ে মাছ ধরার ভান করে আড্ডা—হাহা!',
      textEn: 'And afternoons pretending to fish by the canal while chatting for hours—haha!',
      mood: 'laugh',
      durationMs: 3900,
    },
  ],
  [
    {
      seatOffset: 0,
      delayMs: 0,
      textBn: 'আকাশ কালো করে মেঘ জমলেই আমাদের পাড়ার বাচ্চারা আগে থেকেই খেলার বল নিয়ে মাঠে!',
      textEn: 'Whenever dark rain clouds gathered, kids in our neighborhood sprinted to the field with a ball!',
      mood: 'smile',
      durationMs: 4100,
    },
    {
      seatOffset: 1,
      delayMs: 3500,
      textBn: 'হাহা, কাদার মধ্যে এমন পিছলে গোল দিত যে চেনাই যেত না কে কোন দলে!',
      textEn: 'Haha, sliding in the mud so hard nobody could tell which team anyone played for!',
      mood: 'laugh',
      durationMs: 3900,
    },
  ],
  [
    {
      seatOffset: 0,
      delayMs: 0,
      textBn: 'নতুন জুতা পরে প্রথম দিন রাস্তায় নামলেই দেখবে কেউ না কেউ পা মাড়িয়ে দিয়েছে!',
      textEn: 'Wear brand-new shoes outside once, and someone instantly steps right on your toes!',
      mood: 'sigh',
      durationMs: 4000,
    },
    {
      seatOffset: 2,
      delayMs: 3400,
      textBn: 'হাহা, তাও আবার মুখে মিষ্টি হাসি দিয়ে বলে—"ওহ সরি ভাই, খেয়াল করিনি!"',
      textEn: 'Haha, and gives a sweet smile saying—"Oh sorry bro, didn’t notice!"',
      mood: 'laugh',
      durationMs: 3800,
    },
  ],
  [
    {
      seatOffset: 0,
      delayMs: 0,
      textBn: 'আমাদের এলাকার বড় ভাই সবসময় বলে—"আরে তুই আমার নাম বলবি, কোনো সমস্যা হবে না!"',
      textEn: 'A senior guy in our area always brags—"Just drop my name, zero trouble!"',
      mood: 'talk',
      durationMs: 4100,
    },
    {
      seatOffset: 1,
      delayMs: 3500,
      textBn: 'একদিন দোকানদারকে তার নাম বলতেই দোকানদার বলে—"ওর বাকি টাকাটাও তাহলে তুই দিয়ে যা!" হাহা!',
      textEn: 'Once I dropped his name at a shop and the owner said—"Great, pay his old tab too!" Haha!',
      mood: 'laugh',
      durationMs: 4200,
    },
  ],
  [
    {
      seatOffset: 0,
      delayMs: 0,
      textBn: 'একবার বিদ্যুৎ চলে যাওয়ায় মোমবাতি জ্বালিয়ে আমরা ভূতের গল্প শোনাচ্ছিলাম।',
      textEn: 'During a blackout once we lit candles and started telling scary ghost stories.',
      mood: 'talk',
      durationMs: 4000,
    },
    {
      seatOffset: 2,
      delayMs: 3400,
      textBn: 'হঠাৎ টেবিলের নিচে বিড়াল পায়ে ছোঁয়া দিতেই সবাই এমন লাফ—মোমবাতি নিভে আরও অন্ধকার—হাহা!',
      textEn: 'A cat brushed someone’s ankle under the table and everyone jumped, blowing out the candle—haha!',
      mood: 'laugh',
      durationMs: 4200,
    },
  ],
  [
    {
      seatOffset: 0,
      delayMs: 0,
      textBn: 'অফিসের মিটিংয়ে বসকে খুব সিরিয়াসভাবে মাথা নাড়ছি, অথচ মাথায় ঘুরছে বিকেলের সিঙ্গারা!',
      textEn: 'Nodding seriously at the boss in a long meeting while daydreaming about afternoon singaras!',
      mood: 'laugh',
      durationMs: 4100,
    },
    {
      seatOffset: 1,
      delayMs: 3500,
      textBn: 'হাহাহা! কর্পোরেট জীবনের আসল শিল্প তো এটাই ভাই—চোখ খোলা রেখে স্বপ্ন দেখা!',
      textEn: 'Hahaha! That is the true art of office life—daydreaming with both eyes wide open!',
      mood: 'laugh',
      durationMs: 3900,
    },
  ],
  [
    {
      seatOffset: 0,
      delayMs: 0,
      textBn: 'বন্ধুদের আড্ডায় একটাই অলিখিত নিয়ম—যে আগে উঠে যাবে, তার নামে ১০০ কেচ্ছা বানানো হবে!',
      textEn: 'One unwritten rule of friends’ adda—whoever leaves first gets roasted for the next hour!',
      mood: 'laugh',
      durationMs: 4100,
    },
    {
      seatOffset: 2,
      delayMs: 3500,
      textBn: 'ঠিক বলেছ! ওই ভয়েই রাত ১১টা বাজলেও কেউ চেয়ার ছাড়তে চায় না—হাহা!',
      textEn: 'Spot on! Out of pure fear, nobody dares leave their chair even at 11 PM—haha!',
      mood: 'laugh',
      durationMs: 3900,
    },
  ],
  [
    {
      seatOffset: 0,
      delayMs: 0,
      textBn: 'গ্রামে ঘুরতে গিয়ে বড়শি ফেলে সারাদিন বসে একটা তেলাপিয়াও পাইনি।',
      textEn: 'Went fishing with a bamboo rod in the village all day and didn’t catch a single tilapia.',
      mood: 'sigh',
      durationMs: 4000,
    },
    {
      seatOffset: 1,
      delayMs: 3400,
      textBn: 'শেষে বাজার থেকে রুই কিনে নিয়ে বাসায় গিয়ে বলল—"নদীতে আজ দারুণ মাছ ধরেছি!" হাহা!',
      textEn: 'Finally bought a Rui from the bazaar and told family—"Look what I reeled in!" Haha!',
      mood: 'laugh',
      durationMs: 4100,
    },
  ],
  [
    {
      seatOffset: 0,
      delayMs: 0,
      textBn: 'একবার নতুন সাইকেল শিখতে গিয়ে ব্রেক মারার বদলে সোজা পুকুরের কাদায় ডাইভ!',
      textEn: 'Learning to ride a bike once, instead of braking I took a header straight into pond mud!',
      mood: 'talk',
      durationMs: 4100,
    },
    {
      seatOffset: 2,
      delayMs: 3500,
      textBn: 'হাহাহা! সাইকেল তো ডুবলই, সাথে তোর সাদা পাঞ্জাবি হয়ে গেল কাদাবর্ণ!',
      textEn: 'Hahaha! The bicycle sank and your white panjabi got an instant mud makeover!',
      mood: 'laugh',
      durationMs: 3900,
    },
  ],
  [
    {
      seatOffset: 0,
      delayMs: 0,
      textBn: 'ঈদের জামা কিনতে মার্কেটে গিয়ে প্রথম দোকানেরটাই পছন্দ, তবু ১০টা দোকান ঘোরার নিয়ম!',
      textEn: 'Shopping for Eid, you like the very first shop’s shirt, yet still must check 10 more!',
      mood: 'smile',
      durationMs: 4100,
    },
    {
      seatOffset: 1,
      delayMs: 3500,
      textBn: 'হাহা, আর ৩ ঘণ্টা ঘুরে ঠিক প্রথম দোকানেই ফিরে এসে দেখি ওটা বিক্রি হয়ে গেছে!',
      textEn: 'Haha, after walking 3 hours you return to shop #1 only to find it sold out!',
      mood: 'laugh',
      durationMs: 4000,
    },
  ],
  [
    {
      seatOffset: 0,
      delayMs: 0,
      textBn: 'রাস্তার মোড়ে মামার দোকানের ঝাল পিয়াজু আর মচমচে বেগুনি—সন্ধ্যার সেরা উপহার!',
      textEn: 'Hot crunchy piyaju and beguni from the corner stall—evening’s greatest treasure!',
      mood: 'smile',
      durationMs: 4000,
    },
    {
      seatOffset: 2,
      delayMs: 3400,
      textBn: 'সাথে কাগজের ঠোঙায় একটু কাঁচামরিচ পেলে তো কার্ড খেলার জোশ ডাবল হয়ে যায়!',
      textEn: 'Add green chili in a paper cone and card-playing energy immediately doubles!',
      mood: 'laugh',
      durationMs: 3900,
    },
  ],
  [
    {
      seatOffset: 0,
      delayMs: 0,
      textBn: 'গতকাল এক বন্ধু জিম ভর্তি হয়েই আয়নার সামনে ৩০টা সেলফি তুলেছে প্রথম দিনেই!',
      textEn: 'A friend joined the gym yesterday and took 30 mirror selfies on day one!',
      mood: 'laugh',
      durationMs: 4000,
    },
    {
      seatOffset: 1,
      delayMs: 3400,
      textBn: 'হাহা, পরের দিন গা ব্যথার চোটে তো এক সপ্তাহ বিছানা থেকেই উঠতে পারেনি!',
      textEn: 'Haha, next day he was so sore he couldn’t get out of bed for a whole week!',
      mood: 'laugh',
      durationMs: 3900,
    },
  ],
  [
    {
      seatOffset: 0,
      delayMs: 0,
      textBn: 'বাংলাদেশের খেলা থাকলে তো আমাদের পাড়ায় স্টেডিয়ামের চেয়েও বড় চিৎকার শোনা যায়!',
      textEn: 'During a Bangladesh cricket match, our alley roars louder than the stadium itself!',
      mood: 'smile',
      durationMs: 4100,
    },
    {
      seatOffset: 2,
      delayMs: 3500,
      textBn: 'হ্যাঁ, আর লাস্ট ওভারে ১ রান লাগলে পুরো গলি দম বন্ধ করে বসে থাকে!',
      textEn: 'Yes, and when 1 run is needed in the final over, the whole street holds its breath!',
      mood: 'talk',
      durationMs: 3900,
    },
  ],
  [
    {
      seatOffset: 0,
      delayMs: 0,
      textBn: 'দাদি বলতেন—"যত জোরে হাসবি, ঘরের রোগ-ব্যাধি তত দূরে পালাবে!"',
      textEn: 'Grandma used to say—"The louder you laugh together, the farther worries run away!"',
      mood: 'smile',
      durationMs: 4000,
    },
    {
      seatOffset: 1,
      delayMs: 3400,
      textBn: 'সেই হিসেবে আমাদের এই কার্ডের আড্ডাই তো সেরা ওষুধ—হাহাহা!',
      textEn: 'By that logic, our card baithak is the best medicine in town—hahaha!',
      mood: 'laugh',
      durationMs: 3800,
    },
  ],
  [
    {
      seatOffset: 0,
      delayMs: 0,
      textBn: 'একবার নতুন ল্যাপটপ কিনে বন্ধু এমন ভাব ধরল যেন সে নাসার বিজ্ঞানী!',
      textEn: 'Once a friend bought a new laptop and acted like a NASA rocket scientist!',
      mood: 'talk',
      durationMs: 3900,
    },
    {
      seatOffset: 2,
      delayMs: 3300,
      textBn: 'পরে দেখি সেই ১ লাখ টাকার ল্যাপটপে শুধু লুডু আর কার্ডই খেলে সারাদিন—হাহা!',
      textEn: 'Turns out he uses that pricey laptop all day just for Ludo and card games—haha!',
      mood: 'laugh',
      durationMs: 4000,
    },
  ],
  [
    {
      seatOffset: 0,
      delayMs: 0,
      textBn: 'শহরের কোলাহল থেকে পালিয়ে মাঝে মাঝে চায়ের বাগানের রাস্তায় হারিয়ে যেতে ইচ্ছে করে।',
      textEn: 'Sometimes I just want to escape city traffic and get lost along Sylhet’s tea-garden roads.',
      mood: 'smile',
      durationMs: 4100,
    },
    {
      seatOffset: 1,
      delayMs: 3500,
      textBn: 'চলো না, পরের ছুটিতে সবাই মিলে শ্রীমঙ্গলে গিয়ে সাত রঙের চা খেয়ে আসি!',
      textEn: 'Let’s do it! Next holiday we all go to Srimangal for seven-layer tea!',
      mood: 'smile',
      durationMs: 3900,
    },
  ],
  [
    {
      seatOffset: 0,
      delayMs: 0,
      textBn: 'বাড়ির পাশে বাগান থেকে কাঁচা আম পেড়ে নুন-মরিচ দিয়ে মাখার স্মৃতি ভুলা যায়?',
      textEn: 'Can anyone ever forget mixing fresh green mangoes from the yard with salt and chili?',
      mood: 'smile',
      durationMs: 4100,
    },
    {
      seatOffset: 2,
      delayMs: 3500,
      textBn: 'উফফ, নাম নিতেই তো জিভে জল এসে গেল—কতদিন ওভাবে খাওয়া হয় না!',
      textEn: 'Oof, just naming it makes my mouth water—been way too long!',
      mood: 'laugh',
      durationMs: 3800,
    },
  ],
  [
    {
      seatOffset: 0,
      delayMs: 0,
      textBn: 'এক বন্ধু কফি শপে গিয়ে দামি মেনু না বুঝে এমন একটা নামের কফি অর্ডার দিল...',
      textEn: 'At a fancy cafe, a friend could not read the menu and picked the fanciest sounding coffee...',
      mood: 'talk',
      durationMs: 4100,
    },
    {
      seatOffset: 1,
      delayMs: 3500,
      textBn: 'শেষে ৩৫০ টাকায় ছোট্ট এক আঙুল সমান এসপ্রেসো পেয়ে মুখ চুন—হাহাহা!',
      textEn: 'Paid 350 taka for a tiny thimble-sized espresso shot and stared in shock—hahaha!',
      mood: 'laugh',
      durationMs: 4100,
    },
  ],
  [
    {
      seatOffset: 0,
      delayMs: 0,
      textBn: 'কার্ড খেলতে বসে যে যত বেশি হিসাব কষে, দিনশেষে সেই নাকি ২ পয়েন্টে হারে—হাহা!',
      textEn: 'Notice how whoever calculates ten moves ahead still loses by 2 points at the end—haha!',
      mood: 'laugh',
      durationMs: 4100,
    },
    {
      seatOffset: 2,
      delayMs: 3500,
      textBn: 'কারণ ভাই, খেলাটা শুধু অঙ্কের নয়—সাহস আর ভাগ্যেরও খেলা!',
      textEn: 'Because cards are not just math, friend—courage and luck rule the table!',
      mood: 'smile',
      durationMs: 3800,
    },
  ],
  [
    {
      seatOffset: 0,
      delayMs: 0,
      textBn: 'আমাদের বাসার নিচের দারোয়ান চাচা এমন গান গায়, মাঝে মাঝে মনে হয় রেডিও চলছে!',
      textEn: 'Our building guard Uncle sings classic tunes so well it sounds like a live radio!',
      mood: 'smile',
      durationMs: 4000,
    },
    {
      seatOffset: 1,
      delayMs: 3400,
      textBn: 'বাঁশের বাঁশি আর বাউল গানের সুর—বাংলার মাটিতে মিশে আছে রে ভাই!',
      textEn: 'Bamboo flutes and Baul folk melodies—woven right into our soil!',
      mood: 'smile',
      durationMs: 3800,
    },
  ],
  [
    {
      seatOffset: 0,
      delayMs: 0,
      textBn: 'মনে পড়ে ছোটবেলায় কাগজের নৌকা বানিয়ে বৃষ্টির পানিতে ভাসাতাম গলিতে?',
      textEn: 'Remember folding paper boats as kids and racing them down flooded alleyways?',
      mood: 'smile',
      durationMs: 4000,
    },
    {
      seatOffset: 2,
      delayMs: 3400,
      textBn: 'হাহা, আমার নৌকা সবসময় দুই হাত যেতেই ডুবে যেত—তবুও আবার বানাতাম!',
      textEn: 'Haha, my boat always sank after two feet—and still I kept folding more!',
      mood: 'laugh',
      durationMs: 3900,
    },
  ],
  [
    {
      seatOffset: 0,
      delayMs: 0,
      textBn: 'একদিন আমরা বন্ধুরা মিলে খালি পকেটে ২০ টাকার বাদাম নিয়ে লেকের পাড়ে ৪ ঘণ্টা কাটিয়েছিলাম!',
      textEn: 'Once we were dead broke, bought 20 taka of roasted peanuts, and talked 4 hours by the lake!',
      mood: 'smile',
      durationMs: 4200,
    },
    {
      seatOffset: 1,
      delayMs: 3600,
      textBn: 'সত্যি বলতে, পকেট ভরা টাকার চেয়ে খাঁটি বন্ধুত্বের আড্ডাই জীবনের সেরা সম্পদ!',
      textEn: 'Honestly, true friendship beats a full wallet any day of the week!',
      mood: 'smile',
      durationMs: 3900,
    },
  ],
  [
    {
      seatOffset: 0,
      delayMs: 0,
      textBn: 'মাঝে মাঝে মনে হয়, ঘড়িটা যদি এই আড্ডার সময়ে এসে থেমে থাকত!',
      textEn: 'Sometimes I wish the wall clock would just pause whenever our baithak gets going!',
      mood: 'smile',
      durationMs: 4000,
    },
    {
      seatOffset: 2,
      delayMs: 3400,
      textBn: 'একদম ঠিক—তখন কাজ-কর্ম ভুলে শুধু ৩২ কার্ডের দুনিয়ায় থাকা যেত—হাহা!',
      textEn: 'So true—forgetting all deadlines and living in this 32-card world—haha!',
      mood: 'laugh',
      durationMs: 3900,
    },
  ],
  [
    {
      seatOffset: 0,
      delayMs: 0,
      textBn: 'গত পিকনিকে আমার বন্ধু রান্নার দায়িত্ব নিয়ে ভাতের হাঁড়িতে এত পানি দিল যে পায়েস হয়ে গেল!',
      textEn: 'At last picnic my friend was in charge of rice and added so much water it turned to porridge!',
      mood: 'talk',
      durationMs: 4200,
    },
    {
      seatOffset: 1,
      delayMs: 3600,
      textBn: 'হাহাহা! তারপর নাম দিল "স্পেশাল দেশি রিসোতো"—সবাই হাসতে হাসতে খেয়েছে!',
      textEn: 'Hahaha! He rebranded it "Special Desi Risotto" and everyone ate it laughing!',
      mood: 'laugh',
      durationMs: 3900,
    },
  ],
  [
    {
      seatOffset: 0,
      delayMs: 0,
      textBn: 'ডাক্তার বলেছে দুশ্চিন্তা কমাতে, তাই প্রতিদিন সন্ধ্যায় এখানে এসে আড্ডা দিই!',
      textEn: 'Doctor told me to reduce stress, so I come straight to this card baithak every evening!',
      mood: 'laugh',
      durationMs: 4000,
    },
    {
      seatOffset: 2,
      delayMs: 3400,
      textBn: 'হাহা, খালি তোর ব্লাড প্রেশার আবার ৩০-৩১ বিড হেরে গিয়ে বেড়ে না যায় যেন!',
      textEn: 'Haha, just make sure missing a 30-31 bid doesn’t spike your blood pressure instead!',
      mood: 'laugh',
      durationMs: 4000,
    },
  ],
  [
    {
      seatOffset: 0,
      delayMs: 0,
      textBn: 'একবার নতুন সানগ্লাস পরে এত ভাব নিলাম, শেষে ওটা কপালের ওপর রেখেই খুঁজছি—"চশমা কই গেল?"',
      textEn: 'Once I posed with new sunglasses, slid them onto my forehead, and searched ten minutes for them!',
      mood: 'talk',
      durationMs: 4200,
    },
    {
      seatOffset: 1,
      delayMs: 3600,
      textBn: 'হাহাহা! যেমন হাতে ৩২ নম্বর রেখে জিজ্ঞেস করিস—"কার কাছে বড় কার্ড রে?"',
      textEn: 'Hahaha! Just like holding #32 in hand and asking—"Who’s got the big cards?"',
      mood: 'laugh',
      durationMs: 3900,
    },
  ],
  [
    {
      seatOffset: 0,
      delayMs: 0,
      textBn: 'আমাদের এলাকার কুকুরটাও দেখি আজকাল ঠিক বিকেল ৫টায় সিঙ্গারা দোকানের সামনে লাইন দেয়!',
      textEn: 'Even our neighborhood street dog lines up outside the singara stall sharp at 5 PM!',
      mood: 'smile',
      durationMs: 4100,
    },
    {
      seatOffset: 2,
      delayMs: 3500,
      textBn: 'হাহা, ও জানে আমরা কার্ড খেলতে বসলে অর্ধেক সিঙ্গারা ওর ভাগেই পড়ে!',
      textEn: 'Haha, it knows whenever we start a card game, half a singara comes its way!',
      mood: 'laugh',
      durationMs: 3900,
    },
  ],
  [
    {
      seatOffset: 0,
      delayMs: 0,
      textBn: 'গ্রামে ঘুরতে গিয়ে একটা পুকুরে পা ডুবিয়ে বসে ছিলাম, হঠাৎ মাছ এসে পায়ে সুড়সুড়ি!',
      textEn: 'Sitting with my feet dipped in a village pond once, tiny fish started tickling my toes!',
      mood: 'smile',
      durationMs: 4100,
    },
    {
      seatOffset: 1,
      delayMs: 3500,
      textBn: 'হাহা, শহরের মানুষ ওটাকেই লাখ টাকা দিয়ে "ফিশ স্পা" বলে ডাকে—গ্রামে ফ্রি!',
      textEn: 'Haha, city folks pay big money calling that a "Fish Spa"—free in the village!',
      mood: 'laugh',
      durationMs: 3900,
    },
  ],
  [
    {
      seatOffset: 0,
      delayMs: 0,
      textBn: 'রাস্তার মোড়ে জাদুকরের ভেলকি দেখতে গিয়ে একবার পকেটের ভাংতি টাকা গায়েব হয়ে গেছিল—হাহা!',
      textEn: 'Watching a street magician once, my pocket change vanished as the grand finale—haha!',
      mood: 'laugh',
      durationMs: 4100,
    },
    {
      seatOffset: 2,
      delayMs: 3500,
      textBn: 'আজ কার্ড কাটার সময় কিন্তু চোখ খোলা রাখিস—এখানেও জাদু চলছে!',
      textEn: 'Keep both eyes sharp while cutting the deck today—magic happens here too!',
      mood: 'smile',
      durationMs: 3800,
    },
  ],
  [
    {
      seatOffset: 0,
      delayMs: 0,
      textBn: 'পুরোনো ছবি অ্যালবাম খুলে দেখলে নিজের চুলের স্টাইল দেখেই এখন লজ্জা লাগে—হাহা!',
      textEn: 'Opening old photo albums now, I cringe laughing at my own vintage haircuts—haha!',
      mood: 'laugh',
      durationMs: 4100,
    },
    {
      seatOffset: 1,
      delayMs: 3500,
      textBn: 'তাও তো ভালো, ওই ছবিগুলো ছাড়া আজ আর কী নিয়ে হাসতাম আমরা?',
      textEn: 'Still worth it—without those awkward photos, what else would we roast today?',
      mood: 'smile',
      durationMs: 3800,
    },
  ],
  [
    {
      seatOffset: 0,
      delayMs: 0,
      textBn: 'বাড়ির ছাদে মাটি ভরে আমার বাবা এমন লাউ ফলায় যে প্রতিবেশীরাও ভাগ পায়!',
      textEn: 'My dad grows rooftop bottle-gourds so huge that the whole neighborhood gets a share!',
      mood: 'smile',
      durationMs: 4100,
    },
    {
      seatOffset: 2,
      delayMs: 3500,
      textBn: 'চিংড়ি দিয়ে ছাদের তাজা লাউ—ভাই, একথা শুনলেই তো ভাত খেতে মন চায়!',
      textEn: 'Fresh rooftop gourd cooked with prawns—bro, you just made me crave dinner!',
      mood: 'smile',
      durationMs: 3800,
    },
  ],
  [
    {
      seatOffset: 0,
      delayMs: 0,
      textBn: 'নতুন বছর এলেই প্রতিজ্ঞা করি—"কাল থেকে নিয়ম করে ভোরে হাঁটবো!"',
      textEn: 'Every New Year I solemnly swear—"Starting tomorrow, morning walks at dawn!"',
      mood: 'talk',
      durationMs: 4000,
    },
    {
      seatOffset: 1,
      delayMs: 3400,
      textBn: 'হাহা, প্রথম দিন জুতা বেঁধে বারান্দা পর্যন্ত গিয়েই ঠান্ডা হাওয়ায় ফিরে কম্বলের নিচে!',
      textEn: 'Haha, tied your sneakers on day one, stepped onto the balcony, felt cold wind, and went back to bed!',
      mood: 'laugh',
      durationMs: 4200,
    },
  ],
  [
    {
      seatOffset: 0,
      delayMs: 0,
      textBn: 'গল্পের আসরে একটাই মজা—সময় কখন কেটে যায় কেউ টেরও পায় না!',
      textEn: 'The best part of a good story circle—nobody notices how fast the evening flies!',
      mood: 'smile',
      durationMs: 4000,
    },
    {
      seatOffset: 2,
      delayMs: 3400,
      textBn: 'আর প্লেটে গরম চা-বিস্কুট থাকলে তো ঘড়ির কাঁটাও থমকে দাঁড়ায়!',
      textEn: 'And with hot tea and biscuits on the tray, even time slows down for us!',
      mood: 'smile',
      durationMs: 3800,
    },
  ],
  [
    {
      seatOffset: 0,
      delayMs: 0,
      textBn: 'একবার বাসায় চোর ঢোকার শব্দ শুনে বাবা লাঠি হাতে নেমে দেখে ইঁদুর হাঁড়ি উল্টেছে!',
      textEn: 'Hearing a burglar sound once, Dad charged downstairs with a stick only to catch a rat!',
      mood: 'talk',
      durationMs: 4100,
    },
    {
      seatOffset: 1,
      delayMs: 3500,
      textBn: 'হাহাহা! বেচারা ইঁদুরও নিশ্চয়ই বাবার ভাব দেখে হার্ট অ্যাটাক খাওয়ার জোগাড়!',
      textEn: 'Hahaha! Poor rat probably almost had a heart attack seeing Dad’s action pose!',
      mood: 'laugh',
      durationMs: 4000,
    },
  ],
  [
    {
      seatOffset: 0,
      delayMs: 0,
      textBn: 'চায়ের কাপে বিস্কুট ডুবাতে গিয়ে আধখানা ভেতরে পড়ে গেলে যে কষ্ট হয়—তা কোনো ভাষায় বোঝানো যায় না!',
      textEn: 'The heartbreak when half your biscuit breaks off and sinks to the bottom of your tea cup!',
      mood: 'sigh',
      durationMs: 4200,
    },
    {
      seatOffset: 2,
      delayMs: 3600,
      textBn: 'হাহাহা! আর সেটা উদ্ধার করতে আরেকটা বিস্কুট ডুবিয়ে সেটাও হারিয়ে ফেলা!',
      textEn: 'Hahaha! And sending a second biscuit in as a rescue mission only to lose both!',
      mood: 'laugh',
      durationMs: 4000,
    },
  ],
  [
    {
      seatOffset: 0,
      delayMs: 0,
      textBn: 'একদিন দেরি করে বাসায় ঢোকায় আম্মা এমনভাবে তাকিয়েছিলেন—চোখেই যেন ১ লক্ষ ওয়াট লাইট!',
      textEn: 'Coming home late once, Mom stared at me with the power of a million-watt spotlight!',
      mood: 'talk',
      durationMs: 4100,
    },
    {
      seatOffset: 1,
      delayMs: 3500,
      textBn: 'হাহা, কোনো বকা লাগেনি—ওই এক চাউনিতেই পরের ৩ দিন সোজা হয়ে চলেছিলে!',
      textEn: 'Haha, zero yelling needed—that single look kept you disciplined for three days straight!',
      mood: 'laugh',
      durationMs: 3900,
    },
  ],
  [
    {
      seatOffset: 0,
      delayMs: 0,
      textBn: 'গাছতলায় বসে বাতাসে ঘুড়ির সুতোয় টান দেওয়ার আনন্দ কোনো ভিডিও গেমে পাবে না!',
      textEn: 'No video game can match the tug of kite string under a breezy shade tree!',
      mood: 'smile',
      durationMs: 4000,
    },
    {
      seatOffset: 2,
      delayMs: 3400,
      textBn: 'তবে আমাদের এই কার্ডের টেবিলও কম যায় না—একদম আসল মাঠের মতোই জমে!',
      textEn: 'Though this card table comes pretty close—just as thrilling as the open field!',
      mood: 'smile',
      durationMs: 3800,
    },
  ],
  [
    {
      seatOffset: 0,
      delayMs: 0,
      textBn: 'মেলা থেকে এক বন্ধু পুতুল কিনে এনে দেখে পেছনে "মেড ইন চকবাজার" লেখা—হাহা!',
      textEn: 'A friend bought an "imported souvenir" at a fair and saw "Made in Chawkbazar" on the back—haha!',
      mood: 'laugh',
      durationMs: 4100,
    },
    {
      seatOffset: 1,
      delayMs: 3500,
      textBn: 'হাহাহা! তাও দাম নিয়েছিল তিনগুণ—"বিদেশি মাল" বলে!',
      textEn: 'Hahaha! Still paid triple the price thinking it was exotic goods!',
      mood: 'laugh',
      durationMs: 3700,
    },
  ],
  [
    {
      seatOffset: 0,
      delayMs: 0,
      textBn: 'খেলা শেষে যে আজ সবার নিচে থাকবে, সে পরের সপ্তাহে সবার চায়ের বিল দেবে—ডিল?',
      textEn: 'Whoever finishes last tonight pays next week’s tea stall bill—deal?',
      mood: 'smile',
      durationMs: 4100,
    },
    {
      seatOffset: 2,
      delayMs: 3500,
      textBn: 'ডান! এই শর্ত শুনতেই সবার চোখ আরও চকচক করে উঠেছে দেখ—হাহা!',
      textEn: 'Done! Look how everyone’s eyes suddenly locked in after hearing that—haha!',
      mood: 'laugh',
      durationMs: 3900,
    },
  ],
];

/**
 * 20 playful, tasteful cheeky adult Bengali Baithak stories (১৮+ দুষ্টু-মিষ্টি আড্ডা)
 * mixing romance, spouse teasing, secret crushes, honeymoon humor, and late-night confessions.
 */
export const ADULT_ADDA_STORIES: AddaStoryBeat[][] = [
  [
    {
      seatOffset: 0,
      delayMs: 0,
      textBn: 'রাত ২টার সময় দেখি ও বারান্দায় দাঁড়িয়ে ফিসফিস করে কথা বলছে—ব্যাপারটা কী রে ভাই?',
      textEn: 'Saw you whispering on the balcony at 2 AM—what is the secret, buddy?',
      mood: 'smile',
      durationMs: 4100,
    },
    {
      seatOffset: 1,
      delayMs: 3500,
      textBn: 'হাহাহা! রোমান্স তো দেখি একদম তুঙ্গে, আমাদের সামনে সাধু সেজে বসে আছে!',
      textEn: 'Hahaha! Romance is in full swing while acting innocent in front of us!',
      mood: 'laugh',
      durationMs: 3900,
    },
    {
      seatOffset: 2,
      delayMs: 6900,
      textBn: 'আরে চুপ কর! প্রেমিকা শুনলে আজ কার্ডের বদলে আমারই কার্ড কেটে দেবে—হাহা!',
      textEn: 'Shh! If my girlfriend hears, she will cut me instead of the deck—haha!',
      mood: 'laugh',
      durationMs: 3800,
    },
  ],
  [
    {
      seatOffset: 0,
      delayMs: 0,
      textBn: 'বিয়ের আগে বলতি—আমি বউকে একদম হাতের মুঠোয় রাখবো! এখন সন্ধ্যা ৭টায় বউয়ের কল এলেই কাঁপিস!',
      textEn: 'Before marriage you said you would rule the roost—now you shake at a 7 PM spouse call!',
      mood: 'talk',
      durationMs: 4300,
    },
    {
      seatOffset: 1,
      delayMs: 3700,
      textBn: 'হাহাহা! বউ বাসায় না ঢুকলে যে রাতের ডিনার আর রোমান্স দুটোই ক্যানসেল হবে ভাই!',
      textEn: 'Hahaha! Miss curfew and both dinner and romance get canceled tonight!',
      mood: 'laugh',
      durationMs: 4000,
    },
  ],
  [
    {
      seatOffset: 0,
      delayMs: 0,
      textBn: 'বড় কার্ডটা বুকের কাছে এমনভাবে চেপে ধরেছিস যেন প্রেমিকার প্রথম প্রেমপত্র—হাহা!',
      textEn: 'Holding that big card against your chest like your lover’s first love letter—haha!',
      mood: 'laugh',
      durationMs: 4100,
    },
    {
      seatOffset: 2,
      delayMs: 3500,
      textBn: 'আরে ভালোবাসা আর বড় কার্ড—দুটোই শেষ মুহূর্ত পর্যন্ত লুকিয়ে রাখতে হয়!',
      textEn: 'Hey, true love and high cards—both have to stay secret till the final moment!',
      mood: 'smile',
      durationMs: 3900,
    },
  ],
  [
    {
      seatOffset: 0,
      delayMs: 0,
      textBn: 'নতুন বিয়ের পর প্রথম এক মাস তো দেখি আড্ডায় আসতেই ভুলে গেছিলি—হানিমুন নাকি সারা বছর চলল?',
      textEn: 'First month after your wedding you vanished from adda—was the honeymoon all year long?',
      mood: 'smile',
      durationMs: 4300,
    },
    {
      seatOffset: 1,
      delayMs: 3700,
      textBn: 'হাহাহা! নতুন বউয়ের আদরের কাছে আমাদের এই বুড়ো কার্ড কি আর টেকে নাকি?',
      textEn: 'Hahaha! How can our old card game compete with newlywed pampering?',
      mood: 'laugh',
      durationMs: 3900,
    },
  ],
  [
    {
      seatOffset: 0,
      delayMs: 0,
      textBn: 'কলেজের সেই ফার্স্ট বেঞ্চের মেয়েটার দিকে তাকিয়ে থাকতে গিয়েই তো দু’বার ফেল করেছিলি—মনে আছে?',
      textEn: 'Remember failing twice just staring at that first-bench crush back in college?',
      mood: 'talk',
      durationMs: 4200,
    },
    {
      seatOffset: 2,
      delayMs: 3600,
      textBn: 'হাহা, চোখটা এখনো ঠিক হয়নি—রাস্তায় সুন্দরী দেখলেই কার্ড ফেলা ভুলে যায়!',
      textEn: 'Haha, still hasn’t changed—sees someone pretty and forgets what card to play!',
      mood: 'laugh',
      durationMs: 4000,
    },
  ],
  [
    {
      seatOffset: 0,
      delayMs: 0,
      textBn: 'এই রোমান্টিক বৃষ্টির রাতে ব্যাচেলর ফ্ল্যাটে কার্ড না খেলে কারো হাত ধরে কফি খাওয়ার কথা ছিল না?',
      textEn: 'On a romantic rainy night like this, weren’t you supposed to hold someone’s hand over coffee?',
      mood: 'smile',
      durationMs: 4300,
    },
    {
      seatOffset: 1,
      delayMs: 3700,
      textBn: 'হাহাহা! কাটা ঘায়ে নুনের ছিটা দিস না ভাই, সিঙ্গেল জীবনের দুঃখ শুধু বালিশই জানে!',
      textEn: 'Hahaha! Don’t rub salt in the wound—only my pillow knows the pain of being single!',
      mood: 'laugh',
      durationMs: 4000,
    },
  ],
  [
    {
      seatOffset: 0,
      delayMs: 0,
      textBn: 'চোখে চোখে এত দুষ্টু ইশারা কিসের রে? আমরা এখানে খেলতে বসেছি, ডেটিংয়ে আসিনি—হাহা!',
      textEn: 'Why all these cheeky winks? We are here to play cards, not on a date—haha!',
      mood: 'laugh',
      durationMs: 4100,
    },
    {
      seatOffset: 2,
      delayMs: 3500,
      textBn: 'হাহা, প্রেম-ভালোবাসার ডোজ একটু না থাকলে কি আসরের মজা জমে নাকি!',
      textEn: 'Haha, without a tiny pinch of romance and naughtiness, the evening feels too tame!',
      mood: 'laugh',
      durationMs: 3900,
    },
  ],
  [
    {
      seatOffset: 0,
      delayMs: 0,
      textBn: 'আজ গায়ে এত দামী পারফিউম মেখে কার্ড খেলতে আসছিস কেন? কার সাথে গোপন মিটিং ছিল শুনি?',
      textEn: 'Why the luxury cologne just for a card night? Who was the secret date before this?',
      mood: 'smile',
      durationMs: 4200,
    },
    {
      seatOffset: 1,
      delayMs: 3600,
      textBn: 'হাহা, শার্টের কলারে কিন্তু এখনো চুলের ক্লিপের গন্ধ—ধরা পড়ে গেলি তো!',
      textEn: 'Haha, still smelling like rose perfume on your collar—busted completely!',
      mood: 'laugh',
      durationMs: 3900,
    },
  ],
  [
    {
      seatOffset: 0,
      delayMs: 0,
      textBn: 'বউ ঘরে ঢুকতেই ওর ফোনের লক স্ক্রিন হঠাৎ বদলে গেল—কার নামে পাসওয়ার্ড দিলি রে?',
      textEn: 'Notice how your phone lock screen changed the second your wife walked in—whose name is the PIN?',
      mood: 'talk',
      durationMs: 4200,
    },
    {
      seatOffset: 2,
      delayMs: 3600,
      textBn: 'আরে পাগল, বউয়ের জন্মতারিখই দিয়েছি—নইলে তো আজ রাতে সোফায় ঘুমাতে হবে—হাহা!',
      textEn: 'Are you crazy, it is my wife’s birthday—otherwise tonight I am sleeping on the sofa—haha!',
      mood: 'laugh',
      durationMs: 4100,
    },
  ],
  [
    {
      seatOffset: 0,
      delayMs: 0,
      textBn: 'ডেটিং অ্যাপে ছবিতে দেখি জিম-বডি আর বাইক—বাস্তবে গিয়ে দেখা গেল রিকশায় বসে চা খাচ্ছিস!',
      textEn: 'Dating profile shows gym abs and sports bikes—turns out IRL you are sipping stall tea in a lungi!',
      mood: 'laugh',
      durationMs: 4300,
    },
    {
      seatOffset: 1,
      delayMs: 3700,
      textBn: 'হাহাহা! ভালোবাসা তো মনের ব্যাপার, ফিল্টার একটু লাগলে ক্ষতি কী বল?',
      textEn: 'Hahaha! Love is about the heart—what is the harm in a tiny photo filter?',
      mood: 'laugh',
      durationMs: 3900,
    },
  ],
  [
    {
      seatOffset: 0,
      delayMs: 0,
      textBn: 'প্রথম ডেটে এত নার্ভাস ছিলি যে সুন্দরী কফি খেতে চাইল আর তুই অর্ডার করলি গরম দুধ!',
      textEn: 'So nervous on your first date that when she asked for coffee, you ordered warm milk!',
      mood: 'talk',
      durationMs: 4200,
    },
    {
      seatOffset: 2,
      delayMs: 3600,
      textBn: 'হাহাহা! তাও ভালো—সন্ধ্যাটা অন্তত চিরস্মরণীয় হয়ে গেছিল দু’জনের জন্য!',
      textEn: 'Hahaha! Well at least the evening became unforgettable for both of you!',
      mood: 'laugh',
      durationMs: 3900,
    },
  ],
  [
    {
      seatOffset: 0,
      delayMs: 0,
      textBn: 'রিকশার হুড তুলে বৃষ্টির মধ্যে প্রেমিকাকে নিয়ে ঘুরতে যে কী রোমান্টিক লাগে—উফফ!',
      textEn: 'Riding a rickshaw with the hood up in the rain holding someone special—pure romance!',
      mood: 'smile',
      durationMs: 4200,
    },
    {
      seatOffset: 1,
      delayMs: 3600,
      textBn: 'হাহা, খালি মামা পেছনে না তাকিয়ে জোরে প্যাডেল মারলেই রাতটা সার্থক!',
      textEn: 'Haha, as long as the puller keeps looking straight ahead and pedaling fast!',
      mood: 'laugh',
      durationMs: 3900,
    },
  ],
  [
    {
      seatOffset: 0,
      delayMs: 0,
      textBn: 'ব্যাচেলর ফ্ল্যাটে প্রেমিকা আসবে শুনে ৫ মিনিটে পুরো ঘরের সব ময়লা খাটের নিচে ঠেলে দিয়েছিলি!',
      textEn: 'Heard your girlfriend was visiting the bachelor flat and shoved a month of mess under the bed in 5 minutes!',
      mood: 'laugh',
      durationMs: 4300,
    },
    {
      seatOffset: 2,
      delayMs: 3700,
      textBn: 'হাহাহা! তারপর ও চার্জার খুঁজতে খাটের নিচে উঁকি দিতেই সব রহস্য ফাঁস!',
      textEn: 'Hahaha! Then she bent down to find a dropped earring and discovered the whole secret!',
      mood: 'laugh',
      durationMs: 4000,
    },
  ],
  [
    {
      seatOffset: 0,
      delayMs: 0,
      textBn: 'বিয়ের পর প্রথম ভ্যালেন্টাইনে ভেবেছিলি বউকে লাল গোলাপ দিবি—শেষে দিয়ে এলি লাল শাক!',
      textEn: 'Planned to surprise your spouse with red roses on Valentine’s—came back with red spinach from market!',
      mood: 'laugh',
      durationMs: 4300,
    },
    {
      seatOffset: 1,
      delayMs: 3700,
      textBn: 'হাহা, বউ খুশি হয়ে বলে—"প্রেমের চেয়ে আজকের ভাজিটাই বেশি মিষ্টি লাগছে!"',
      textEn: 'Haha, at least your spouse smiled—"Well, dinner tastes sweeter than roses anyway!"',
      mood: 'laugh',
      durationMs: 3900,
    },
  ],
  [
    {
      seatOffset: 0,
      delayMs: 0,
      textBn: 'বিয়েবাড়ির গেটে প্রাক্তনকে হঠাৎ সামনে দেখে যা অবস্থা হয়েছিল তোর—মুখের রঙই উড়ে গেছিল!',
      textEn: 'Bumping into your ex right at the wedding gate drained every bit of color from your face!',
      mood: 'talk',
      durationMs: 4200,
    },
    {
      seatOffset: 2,
      delayMs: 3600,
      textBn: 'হাহা, বউ পাশে দাঁড়ানো ছিল বলেই সেদিন চুপচাপ প্লেট হাতে অন্যদিকে হাঁটা দিয়েছিলাম!',
      textEn: 'Haha, only because my wife was right next to me I calmly walked toward the biryani counter!',
      mood: 'laugh',
      durationMs: 4100,
    },
  ],
  [
    {
      seatOffset: 0,
      delayMs: 0,
      textBn: 'প্রেমিকা রাগ করে ফোন ধরছে না—ওমনি ও ১০১টা "সরি জানু" পাঠিয়ে তবে শান্ত হয়েছে!',
      textEn: 'Girlfriend got mad and stopped picking up—he sent 101 apology texts before getting forgiven!',
      mood: 'smile',
      durationMs: 4200,
    },
    {
      seatOffset: 1,
      delayMs: 3600,
      textBn: 'হাহাহা! ভালোবাসায় হার মানলেই আসল জিত—ঠিক বললাম তো?',
      textEn: 'Hahaha! Surrendering first in romance is the fastest way to win—right?',
      mood: 'laugh',
      durationMs: 3800,
    },
  ],
  [
    {
      seatOffset: 0,
      delayMs: 0,
      textBn: 'মোমবাতির আলোয় রোমান্টিক ডিনার প্ল্যান করেছিলি—হঠাৎ কারেন্ট চলে আসায় পুরো ঘরের হাঁড়ি-কুড়ি দৃশ্যমান!',
      textEn: 'Set up a romantic candlelight dinner—then power came right back exposing the messy kitchen!',
      mood: 'laugh',
      durationMs: 4300,
    },
    {
      seatOffset: 2,
      delayMs: 3700,
      textBn: 'হাহাহা! দুজনে মিলে বাল্ব বন্ধ করে আবার রোমান্স চালু—জিনিস বটে!',
      textEn: 'Hahaha! Quickly flipped the breaker back off to save the romantic mood!',
      mood: 'laugh',
      durationMs: 3900,
    },
  ],
  [
    {
      seatOffset: 0,
      delayMs: 0,
      textBn: 'ফোন হাতে নিয়ে এত মুচকি মুচকি হাসছিস কেন? শালী নাকি অফিসের সুন্দরী কলিগ?',
      textEn: 'Why smiling like that at your phone? Secret crush or cute office colleague?',
      mood: 'smile',
      durationMs: 4100,
    },
    {
      seatOffset: 1,
      delayMs: 3500,
      textBn: 'চুপ কর—বউ পেছনে দাঁড়িয়ে চা আনছে! ধরা পড়লে তোরই আগে খুন হবে—হাহা!',
      textEn: 'Hush—wife is right behind bringing tea! If busted, you go down first—haha!',
      mood: 'laugh',
      durationMs: 4000,
    },
  ],
  [
    {
      seatOffset: 0,
      delayMs: 0,
      textBn: 'রাতের বেলকনিতে ঠান্ডা হাওয়া আর প্রিয় মানুষের হাতের ছোঁয়া—কার্ডের থেকেও কি কম নেশা?',
      textEn: 'Cool night breeze on the balcony holding your sweetheart—even stronger magic than cards!',
      mood: 'smile',
      durationMs: 4200,
    },
    {
      seatOffset: 2,
      delayMs: 3600,
      textBn: 'ওরে রোমান্টিক কবি! আগে এই হাতের ৮টা দান তো তোল, তারপর কাব্য করিস—হাহা!',
      textEn: 'Oh romantic poet! Win your tricks this round first, write love poems later—haha!',
      mood: 'laugh',
      durationMs: 4000,
    },
  ],
  [
    {
      seatOffset: 0,
      delayMs: 0,
      textBn: 'হানিমুন শেষে বাসায় ফিরে দেখে পুরো পাড়ার বন্ধুরা কেক আর ঢোল নিয়ে দরজায়—হাহা!',
      textEn: 'Returned from honeymoon to find all of us waiting at their door with cake and teasing songs!',
      mood: 'laugh',
      durationMs: 4200,
    },
    {
      seatOffset: 1,
      delayMs: 3600,
      textBn: 'হাহাহা! বেচারা বর লজ্জায় বউয়ের আঁচলের পেছনেই প্রায় লুকিয়ে পড়েছিল সেদিন!',
      textEn: 'Hahaha! Poor groom practically hid behind his bride blushing red!',
      mood: 'laugh',
      durationMs: 3900,
    },
  ],
[
    {
      seatOffset: 0,
      delayMs: 0,
      textBn: 'গতকাল বৃষ্টি এমন নামল যে উঠোনে বসা যাচ্ছিল না, শেষে বারান্দায় চৌকি টেনে কার্ড খেলতে বসি।',
      textEn: 'A short Bengali baithak story begins.',
      mood: 'talk',
      durationMs: 4200,
    },
    {
      seatOffset: 1,
      delayMs: 3400,
      textBn: 'একজন ছাতা মাথায় দিয়ে কার্ড খেলতে এসেছিল, ছাতা খুলেই ঘরের অর্ধেক ঢেকে ফেলল!',
      textEn: 'A friend adds a humorous twist.',
      mood: 'laugh',
      durationMs: 3600,
    },
    {
      seatOffset: 2,
      delayMs: 6700,
      textBn: 'তারপর চা আনতে গিয়ে ছাতার পানি ঝরিয়ে সবাইকে ভিজিয়ে দিল।',
      textEn: 'The table reacts with another joke.',
      mood: 'smile',
      durationMs: 3800,
    },
  ],

  [
    {
      seatOffset: 0,
      delayMs: 0,
      textBn: 'এক ভাই আধঘণ্টা ধরে কার্ড খুঁজছে, অথচ কার্ডগুলো তার হাতেই ছিল।',
      textEn: 'A short Bengali baithak story begins.',
      mood: 'talk',
      durationMs: 4200,
    },
    {
      seatOffset: 1,
      delayMs: 3400,
      textBn: 'আমরা বললাম, আগে চশমাটা খুঁজে বের করো!',
      textEn: 'A friend adds a humorous twist.',
      mood: 'laugh',
      durationMs: 3600,
    },
    {
      seatOffset: 2,
      delayMs: 6700,
      textBn: 'চশমা মাথার ওপর দেখে সে নিজেই হেসে গড়িয়ে পড়ল।',
      textEn: 'The table reacts with another joke.',
      mood: 'smile',
      durationMs: 3800,
    },
  ],

  [
    {
      seatOffset: 0,
      delayMs: 0,
      textBn: 'চায়ের দোকানে বসে সবাই বলল আজ যার হার বেশি সে চা দেবে।',
      textEn: 'A short Bengali baithak story begins.',
      mood: 'talk',
      durationMs: 4200,
    },
    {
      seatOffset: 1,
      delayMs: 3400,
      textBn: 'শেষে হিসাব করতে গিয়ে দেখা গেল চা খাওয়ার কাপই কার্ডের চেয়ে বেশি!',
      textEn: 'A friend adds a humorous twist.',
      mood: 'laugh',
      durationMs: 3600,
    },
    {
      seatOffset: 2,
      delayMs: 6700,
      textBn: 'দোকানদার বলল, খেলা বন্ধ করো, আগে কাপের হিসাব মেটাও।',
      textEn: 'The table reacts with another joke.',
      mood: 'smile',
      durationMs: 3800,
    },
  ],

  [
    {
      seatOffset: 0,
      delayMs: 0,
      textBn: 'কার্ডের টানটান মুহূর্তে পাশের বাড়ির মুরগি ডেকে উঠল।',
      textEn: 'A short Bengali baithak story begins.',
      mood: 'talk',
      durationMs: 4200,
    },
    {
      seatOffset: 1,
      delayMs: 3400,
      textBn: 'একজন বলল, মুরগিটাও বুঝি আমার চালের প্রতিবাদ করছে!',
      textEn: 'A friend adds a humorous twist.',
      mood: 'laugh',
      durationMs: 3600,
    },
    {
      seatOffset: 2,
      delayMs: 6700,
      textBn: 'সবাই এমন হাসল যে পরের চাল ভুলে গেল।',
      textEn: 'The table reacts with another joke.',
      mood: 'smile',
      durationMs: 3800,
    },
  ],

  [
    {
      seatOffset: 0,
      delayMs: 0,
      textBn: 'বাজারে মাছ কিনতে গিয়ে দরদাম করতে করতে এক ভাই নিজের দরই ভুলে গেল।',
      textEn: 'A short Bengali baithak story begins.',
      mood: 'talk',
      durationMs: 4200,
    },
    {
      seatOffset: 1,
      delayMs: 3400,
      textBn: 'দোকানদার বলল, মাছ নেবেন নাকি শুধু বক্তৃতা দেবেন?',
      textEn: 'A friend adds a humorous twist.',
      mood: 'laugh',
      durationMs: 3600,
    },
    {
      seatOffset: 2,
      delayMs: 6700,
      textBn: 'সেই গল্প শুনে আজও তার দরদাম শুনলেই সবাই হাসে।',
      textEn: 'The table reacts with another joke.',
      mood: 'smile',
      durationMs: 3800,
    },
  ],

  [
    {
      seatOffset: 0,
      delayMs: 0,
      textBn: 'খেলার মাঝে একজন দাবি করল সে গ্রামের সেরা আম্পায়ার।',
      textEn: 'A short Bengali baithak story begins.',
      mood: 'talk',
      durationMs: 4200,
    },
    {
      seatOffset: 1,
      delayMs: 3400,
      textBn: 'তারপর চায়ের কাপের পাশে রাখা বিস্কুটকে বলল, এটা অফসাইড!',
      textEn: 'A friend adds a humorous twist.',
      mood: 'laugh',
      durationMs: 3600,
    },
    {
      seatOffset: 2,
      delayMs: 6700,
      textBn: 'আমরা বললাম, কার্ড খেলায় আম্পায়ারিং বাদ দিয়ে আগে নিজের চাল ঠিক করো।',
      textEn: 'The table reacts with another joke.',
      mood: 'smile',
      durationMs: 3800,
    },
  ],

  [
    {
      seatOffset: 0,
      delayMs: 0,
      textBn: 'একদিন পুরোনো রেডিওতে গান বাজছিল আর আমরা কার্ড খেলছিলাম।',
      textEn: 'A short Bengali baithak story begins.',
      mood: 'talk',
      durationMs: 4200,
    },
    {
      seatOffset: 1,
      delayMs: 3400,
      textBn: 'হঠাৎ রেডিও বন্ধ হয়ে গেলে একজন নিজেই গাইতে শুরু করল।',
      textEn: 'A friend adds a humorous twist.',
      mood: 'laugh',
      durationMs: 3600,
    },
    {
      seatOffset: 2,
      delayMs: 6700,
      textBn: 'তার গলা শুনে রেডিও আবার চালু করার সিদ্ধান্ত সবাই নিল।',
      textEn: 'The table reacts with another joke.',
      mood: 'smile',
      durationMs: 3800,
    },
  ],

  [
    {
      seatOffset: 0,
      delayMs: 0,
      textBn: 'এক বন্ধু দাবি করল সে দারুণ রান্না জানে।',
      textEn: 'A short Bengali baithak story begins.',
      mood: 'talk',
      durationMs: 4200,
    },
    {
      seatOffset: 1,
      delayMs: 3400,
      textBn: 'তার রান্নার আলু এত লবণাক্ত ছিল যে সবাই পানি খুঁজল।',
      textEn: 'A friend adds a humorous twist.',
      mood: 'laugh',
      durationMs: 3600,
    },
    {
      seatOffset: 2,
      delayMs: 6700,
      textBn: 'সে বলল, আজকের রান্না সমুদ্রের স্বাদে বিশেষভাবে তৈরি!',
      textEn: 'The table reacts with another joke.',
      mood: 'smile',
      durationMs: 3800,
    },
  ],

  [
    {
      seatOffset: 0,
      delayMs: 0,
      textBn: 'আড্ডার সময় বাইরে রিকশার ঘণ্টি বারবার বাজছিল।',
      textEn: 'A short Bengali baithak story begins.',
      mood: 'talk',
      durationMs: 4200,
    },
    {
      seatOffset: 1,
      delayMs: 3400,
      textBn: 'একজন বলল, মনে হচ্ছে রিকশাও আমাদের খেলার স্কোর জানতে চায়।',
      textEn: 'A friend adds a humorous twist.',
      mood: 'laugh',
      durationMs: 3600,
    },
    {
      seatOffset: 2,
      delayMs: 6700,
      textBn: 'শেষে চালক এসে বলল, রাস্তা ছাড়বেন নাকি গল্প চালাবেন?',
      textEn: 'The table reacts with another joke.',
      mood: 'smile',
      durationMs: 3800,
    },
  ],

  [
    {
      seatOffset: 0,
      delayMs: 0,
      textBn: 'ঈদের জামা পরে এক ভাই কার্ড খেলতে এসে বারবার জামা ঠিক করছিল।',
      textEn: 'A short Bengali baithak story begins.',
      mood: 'talk',
      durationMs: 4200,
    },
    {
      seatOffset: 1,
      delayMs: 3400,
      textBn: 'বন্ধু বলল, জামার যত যত্ন নিচ্ছ, কার্ডের তত নিলে জিততে!',
      textEn: 'A friend adds a humorous twist.',
      mood: 'laugh',
      durationMs: 3600,
    },
    {
      seatOffset: 2,
      delayMs: 6700,
      textBn: 'সে উত্তর দিল, জামা নতুন, হার পুরোনো অভ্যাস।',
      textEn: 'The table reacts with another joke.',
      mood: 'smile',
      durationMs: 3800,
    },
  ],

  [
    {
      seatOffset: 0,
      delayMs: 0,
      textBn: 'গতকাল বৃষ্টি এমন নামল যে উঠোনে বসা যাচ্ছিল না, শেষে বারান্দায় চৌকি টেনে কার্ড খেলতে বসি।—হাহা!',
      textEn: 'A short Bengali baithak story begins.',
      mood: 'talk',
      durationMs: 4200,
    },
    {
      seatOffset: 1,
      delayMs: 3400,
      textBn: 'একজন ছাতা মাথায় দিয়ে কার্ড খেলতে এসেছিল, ছাতা খুলেই ঘরের অর্ধেক ঢেকে ফেলল! সবাই তখন হেসে উঠল।',
      textEn: 'A friend adds a humorous twist.',
      mood: 'laugh',
      durationMs: 3600,
    },
    {
      seatOffset: 2,
      delayMs: 6700,
      textBn: 'তারপর চা আনতে গিয়ে ছাতার পানি ঝরিয়ে সবাইকে ভিজিয়ে দিল। আর গল্পটা আজও চলে।',
      textEn: 'The table reacts with another joke.',
      mood: 'smile',
      durationMs: 3800,
    },
  ],

  [
    {
      seatOffset: 0,
      delayMs: 0,
      textBn: 'এক ভাই আধঘণ্টা ধরে কার্ড খুঁজছে, অথচ কার্ডগুলো তার হাতেই ছিল।—হাহা!',
      textEn: 'A short Bengali baithak story begins.',
      mood: 'talk',
      durationMs: 4200,
    },
    {
      seatOffset: 1,
      delayMs: 3400,
      textBn: 'আমরা বললাম, আগে চশমাটা খুঁজে বের করো! সবাই তখন হেসে উঠল।',
      textEn: 'A friend adds a humorous twist.',
      mood: 'laugh',
      durationMs: 3600,
    },
    {
      seatOffset: 2,
      delayMs: 6700,
      textBn: 'চশমা মাথার ওপর দেখে সে নিজেই হেসে গড়িয়ে পড়ল। আর গল্পটা আজও চলে।',
      textEn: 'The table reacts with another joke.',
      mood: 'smile',
      durationMs: 3800,
    },
  ],

  [
    {
      seatOffset: 0,
      delayMs: 0,
      textBn: 'চায়ের দোকানে বসে সবাই বলল আজ যার হার বেশি সে চা দেবে।—হাহা!',
      textEn: 'A short Bengali baithak story begins.',
      mood: 'talk',
      durationMs: 4200,
    },
    {
      seatOffset: 1,
      delayMs: 3400,
      textBn: 'শেষে হিসাব করতে গিয়ে দেখা গেল চা খাওয়ার কাপই কার্ডের চেয়ে বেশি! সবাই তখন হেসে উঠল।',
      textEn: 'A friend adds a humorous twist.',
      mood: 'laugh',
      durationMs: 3600,
    },
    {
      seatOffset: 2,
      delayMs: 6700,
      textBn: 'দোকানদার বলল, খেলা বন্ধ করো, আগে কাপের হিসাব মেটাও। আর গল্পটা আজও চলে।',
      textEn: 'The table reacts with another joke.',
      mood: 'smile',
      durationMs: 3800,
    },
  ],

  [
    {
      seatOffset: 0,
      delayMs: 0,
      textBn: 'কার্ডের টানটান মুহূর্তে পাশের বাড়ির মুরগি ডেকে উঠল।—হাহা!',
      textEn: 'A short Bengali baithak story begins.',
      mood: 'talk',
      durationMs: 4200,
    },
    {
      seatOffset: 1,
      delayMs: 3400,
      textBn: 'একজন বলল, মুরগিটাও বুঝি আমার চালের প্রতিবাদ করছে! সবাই তখন হেসে উঠল।',
      textEn: 'A friend adds a humorous twist.',
      mood: 'laugh',
      durationMs: 3600,
    },
    {
      seatOffset: 2,
      delayMs: 6700,
      textBn: 'সবাই এমন হাসল যে পরের চাল ভুলে গেল। আর গল্পটা আজও চলে।',
      textEn: 'The table reacts with another joke.',
      mood: 'smile',
      durationMs: 3800,
    },
  ],

  [
    {
      seatOffset: 0,
      delayMs: 0,
      textBn: 'বাজারে মাছ কিনতে গিয়ে দরদাম করতে করতে এক ভাই নিজের দরই ভুলে গেল।—হাহা!',
      textEn: 'A short Bengali baithak story begins.',
      mood: 'talk',
      durationMs: 4200,
    },
    {
      seatOffset: 1,
      delayMs: 3400,
      textBn: 'দোকানদার বলল, মাছ নেবেন নাকি শুধু বক্তৃতা দেবেন? সবাই তখন হেসে উঠল।',
      textEn: 'A friend adds a humorous twist.',
      mood: 'laugh',
      durationMs: 3600,
    },
    {
      seatOffset: 2,
      delayMs: 6700,
      textBn: 'সেই গল্প শুনে আজও তার দরদাম শুনলেই সবাই হাসে। আর গল্পটা আজও চলে।',
      textEn: 'The table reacts with another joke.',
      mood: 'smile',
      durationMs: 3800,
    },
  ],

  [
    {
      seatOffset: 0,
      delayMs: 0,
      textBn: 'খেলার মাঝে একজন দাবি করল সে গ্রামের সেরা আম্পায়ার।—হাহা!',
      textEn: 'A short Bengali baithak story begins.',
      mood: 'talk',
      durationMs: 4200,
    },
    {
      seatOffset: 1,
      delayMs: 3400,
      textBn: 'তারপর চায়ের কাপের পাশে রাখা বিস্কুটকে বলল, এটা অফসাইড! সবাই তখন হেসে উঠল।',
      textEn: 'A friend adds a humorous twist.',
      mood: 'laugh',
      durationMs: 3600,
    },
    {
      seatOffset: 2,
      delayMs: 6700,
      textBn: 'আমরা বললাম, কার্ড খেলায় আম্পায়ারিং বাদ দিয়ে আগে নিজের চাল ঠিক করো। আর গল্পটা আজও চলে।',
      textEn: 'The table reacts with another joke.',
      mood: 'smile',
      durationMs: 3800,
    },
  ],

  [
    {
      seatOffset: 0,
      delayMs: 0,
      textBn: 'একদিন পুরোনো রেডিওতে গান বাজছিল আর আমরা কার্ড খেলছিলাম।—হাহা!',
      textEn: 'A short Bengali baithak story begins.',
      mood: 'talk',
      durationMs: 4200,
    },
    {
      seatOffset: 1,
      delayMs: 3400,
      textBn: 'হঠাৎ রেডিও বন্ধ হয়ে গেলে একজন নিজেই গাইতে শুরু করল। সবাই তখন হেসে উঠল।',
      textEn: 'A friend adds a humorous twist.',
      mood: 'laugh',
      durationMs: 3600,
    },
    {
      seatOffset: 2,
      delayMs: 6700,
      textBn: 'তার গলা শুনে রেডিও আবার চালু করার সিদ্ধান্ত সবাই নিল। আর গল্পটা আজও চলে।',
      textEn: 'The table reacts with another joke.',
      mood: 'smile',
      durationMs: 3800,
    },
  ],

  [
    {
      seatOffset: 0,
      delayMs: 0,
      textBn: 'এক বন্ধু দাবি করল সে দারুণ রান্না জানে।—হাহা!',
      textEn: 'A short Bengali baithak story begins.',
      mood: 'talk',
      durationMs: 4200,
    },
    {
      seatOffset: 1,
      delayMs: 3400,
      textBn: 'তার রান্নার আলু এত লবণাক্ত ছিল যে সবাই পানি খুঁজল। সবাই তখন হেসে উঠল।',
      textEn: 'A friend adds a humorous twist.',
      mood: 'laugh',
      durationMs: 3600,
    },
    {
      seatOffset: 2,
      delayMs: 6700,
      textBn: 'সে বলল, আজকের রান্না সমুদ্রের স্বাদে বিশেষভাবে তৈরি! আর গল্পটা আজও চলে।',
      textEn: 'The table reacts with another joke.',
      mood: 'smile',
      durationMs: 3800,
    },
  ],

  [
    {
      seatOffset: 0,
      delayMs: 0,
      textBn: 'আড্ডার সময় বাইরে রিকশার ঘণ্টি বারবার বাজছিল।—হাহা!',
      textEn: 'A short Bengali baithak story begins.',
      mood: 'talk',
      durationMs: 4200,
    },
    {
      seatOffset: 1,
      delayMs: 3400,
      textBn: 'একজন বলল, মনে হচ্ছে রিকশাও আমাদের খেলার স্কোর জানতে চায়। সবাই তখন হেসে উঠল।',
      textEn: 'A friend adds a humorous twist.',
      mood: 'laugh',
      durationMs: 3600,
    },
    {
      seatOffset: 2,
      delayMs: 6700,
      textBn: 'শেষে চালক এসে বলল, রাস্তা ছাড়বেন নাকি গল্প চালাবেন? আর গল্পটা আজও চলে।',
      textEn: 'The table reacts with another joke.',
      mood: 'smile',
      durationMs: 3800,
    },
  ],

  [
    {
      seatOffset: 0,
      delayMs: 0,
      textBn: 'ঈদের জামা পরে এক ভাই কার্ড খেলতে এসে বারবার জামা ঠিক করছিল।—হাহা!',
      textEn: 'A short Bengali baithak story begins.',
      mood: 'talk',
      durationMs: 4200,
    },
    {
      seatOffset: 1,
      delayMs: 3400,
      textBn: 'বন্ধু বলল, জামার যত যত্ন নিচ্ছ, কার্ডের তত নিলে জিততে! সবাই তখন হেসে উঠল।',
      textEn: 'A friend adds a humorous twist.',
      mood: 'laugh',
      durationMs: 3600,
    },
    {
      seatOffset: 2,
      delayMs: 6700,
      textBn: 'সে উত্তর দিল, জামা নতুন, হার পুরোনো অভ্যাস। আর গল্পটা আজও চলে।',
      textEn: 'The table reacts with another joke.',
      mood: 'smile',
      durationMs: 3800,
    },
  ],

  [
    {
      seatOffset: 0,
      delayMs: 0,
      textBn: 'গতকাল বৃষ্টি এমন নামল যে উঠোনে বসা যাচ্ছিল না, শেষে বারান্দায় চৌকি টেনে কার্ড খেলতে বসি।—হাহা!',
      textEn: 'A short Bengali baithak story begins.',
      mood: 'talk',
      durationMs: 4200,
    },
    {
      seatOffset: 1,
      delayMs: 3400,
      textBn: 'একজন ছাতা মাথায় দিয়ে কার্ড খেলতে এসেছিল, ছাতা খুলেই ঘরের অর্ধেক ঢেকে ফেলল! সবাই তখন হেসে উঠল।',
      textEn: 'A friend adds a humorous twist.',
      mood: 'laugh',
      durationMs: 3600,
    },
    {
      seatOffset: 2,
      delayMs: 6700,
      textBn: 'তারপর চা আনতে গিয়ে ছাতার পানি ঝরিয়ে সবাইকে ভিজিয়ে দিল। আর গল্পটা আজও চলে।',
      textEn: 'The table reacts with another joke.',
      mood: 'smile',
      durationMs: 3800,
    },
  ],

  [
    {
      seatOffset: 0,
      delayMs: 0,
      textBn: 'এক ভাই আধঘণ্টা ধরে কার্ড খুঁজছে, অথচ কার্ডগুলো তার হাতেই ছিল।—হাহা!',
      textEn: 'A short Bengali baithak story begins.',
      mood: 'talk',
      durationMs: 4200,
    },
    {
      seatOffset: 1,
      delayMs: 3400,
      textBn: 'আমরা বললাম, আগে চশমাটা খুঁজে বের করো! সবাই তখন হেসে উঠল।',
      textEn: 'A friend adds a humorous twist.',
      mood: 'laugh',
      durationMs: 3600,
    },
    {
      seatOffset: 2,
      delayMs: 6700,
      textBn: 'চশমা মাথার ওপর দেখে সে নিজেই হেসে গড়িয়ে পড়ল। আর গল্পটা আজও চলে।',
      textEn: 'The table reacts with another joke.',
      mood: 'smile',
      durationMs: 3800,
    },
  ],

  [
    {
      seatOffset: 0,
      delayMs: 0,
      textBn: 'চায়ের দোকানে বসে সবাই বলল আজ যার হার বেশি সে চা দেবে।—হাহা!',
      textEn: 'A short Bengali baithak story begins.',
      mood: 'talk',
      durationMs: 4200,
    },
    {
      seatOffset: 1,
      delayMs: 3400,
      textBn: 'শেষে হিসাব করতে গিয়ে দেখা গেল চা খাওয়ার কাপই কার্ডের চেয়ে বেশি! সবাই তখন হেসে উঠল।',
      textEn: 'A friend adds a humorous twist.',
      mood: 'laugh',
      durationMs: 3600,
    },
    {
      seatOffset: 2,
      delayMs: 6700,
      textBn: 'দোকানদার বলল, খেলা বন্ধ করো, আগে কাপের হিসাব মেটাও। আর গল্পটা আজও চলে।',
      textEn: 'The table reacts with another joke.',
      mood: 'smile',
      durationMs: 3800,
    },
  ],

  [
    {
      seatOffset: 0,
      delayMs: 0,
      textBn: 'কার্ডের টানটান মুহূর্তে পাশের বাড়ির মুরগি ডেকে উঠল।—হাহা!',
      textEn: 'A short Bengali baithak story begins.',
      mood: 'talk',
      durationMs: 4200,
    },
    {
      seatOffset: 1,
      delayMs: 3400,
      textBn: 'একজন বলল, মুরগিটাও বুঝি আমার চালের প্রতিবাদ করছে! সবাই তখন হেসে উঠল।',
      textEn: 'A friend adds a humorous twist.',
      mood: 'laugh',
      durationMs: 3600,
    },
    {
      seatOffset: 2,
      delayMs: 6700,
      textBn: 'সবাই এমন হাসল যে পরের চাল ভুলে গেল। আর গল্পটা আজও চলে।',
      textEn: 'The table reacts with another joke.',
      mood: 'smile',
      durationMs: 3800,
    },
  ],

  [
    {
      seatOffset: 0,
      delayMs: 0,
      textBn: 'বাজারে মাছ কিনতে গিয়ে দরদাম করতে করতে এক ভাই নিজের দরই ভুলে গেল।—হাহা!',
      textEn: 'A short Bengali baithak story begins.',
      mood: 'talk',
      durationMs: 4200,
    },
    {
      seatOffset: 1,
      delayMs: 3400,
      textBn: 'দোকানদার বলল, মাছ নেবেন নাকি শুধু বক্তৃতা দেবেন? সবাই তখন হেসে উঠল।',
      textEn: 'A friend adds a humorous twist.',
      mood: 'laugh',
      durationMs: 3600,
    },
    {
      seatOffset: 2,
      delayMs: 6700,
      textBn: 'সেই গল্প শুনে আজও তার দরদাম শুনলেই সবাই হাসে। আর গল্পটা আজও চলে।',
      textEn: 'The table reacts with another joke.',
      mood: 'smile',
      durationMs: 3800,
    },
  ],

  [
    {
      seatOffset: 0,
      delayMs: 0,
      textBn: 'খেলার মাঝে একজন দাবি করল সে গ্রামের সেরা আম্পায়ার।—হাহা!',
      textEn: 'A short Bengali baithak story begins.',
      mood: 'talk',
      durationMs: 4200,
    },
    {
      seatOffset: 1,
      delayMs: 3400,
      textBn: 'তারপর চায়ের কাপের পাশে রাখা বিস্কুটকে বলল, এটা অফসাইড! সবাই তখন হেসে উঠল।',
      textEn: 'A friend adds a humorous twist.',
      mood: 'laugh',
      durationMs: 3600,
    },
    {
      seatOffset: 2,
      delayMs: 6700,
      textBn: 'আমরা বললাম, কার্ড খেলায় আম্পায়ারিং বাদ দিয়ে আগে নিজের চাল ঠিক করো। আর গল্পটা আজও চলে।',
      textEn: 'The table reacts with another joke.',
      mood: 'smile',
      durationMs: 3800,
    },
  ],

  [
    {
      seatOffset: 0,
      delayMs: 0,
      textBn: 'একদিন পুরোনো রেডিওতে গান বাজছিল আর আমরা কার্ড খেলছিলাম।—হাহা!',
      textEn: 'A short Bengali baithak story begins.',
      mood: 'talk',
      durationMs: 4200,
    },
    {
      seatOffset: 1,
      delayMs: 3400,
      textBn: 'হঠাৎ রেডিও বন্ধ হয়ে গেলে একজন নিজেই গাইতে শুরু করল। সবাই তখন হেসে উঠল।',
      textEn: 'A friend adds a humorous twist.',
      mood: 'laugh',
      durationMs: 3600,
    },
    {
      seatOffset: 2,
      delayMs: 6700,
      textBn: 'তার গলা শুনে রেডিও আবার চালু করার সিদ্ধান্ত সবাই নিল। আর গল্পটা আজও চলে।',
      textEn: 'The table reacts with another joke.',
      mood: 'smile',
      durationMs: 3800,
    },
  ],

  [
    {
      seatOffset: 0,
      delayMs: 0,
      textBn: 'এক বন্ধু দাবি করল সে দারুণ রান্না জানে।—হাহা!',
      textEn: 'A short Bengali baithak story begins.',
      mood: 'talk',
      durationMs: 4200,
    },
    {
      seatOffset: 1,
      delayMs: 3400,
      textBn: 'তার রান্নার আলু এত লবণাক্ত ছিল যে সবাই পানি খুঁজল। সবাই তখন হেসে উঠল।',
      textEn: 'A friend adds a humorous twist.',
      mood: 'laugh',
      durationMs: 3600,
    },
    {
      seatOffset: 2,
      delayMs: 6700,
      textBn: 'সে বলল, আজকের রান্না সমুদ্রের স্বাদে বিশেষভাবে তৈরি! আর গল্পটা আজও চলে।',
      textEn: 'The table reacts with another joke.',
      mood: 'smile',
      durationMs: 3800,
    },
  ],

  [
    {
      seatOffset: 0,
      delayMs: 0,
      textBn: 'আড্ডার সময় বাইরে রিকশার ঘণ্টি বারবার বাজছিল।—হাহা!',
      textEn: 'A short Bengali baithak story begins.',
      mood: 'talk',
      durationMs: 4200,
    },
    {
      seatOffset: 1,
      delayMs: 3400,
      textBn: 'একজন বলল, মনে হচ্ছে রিকশাও আমাদের খেলার স্কোর জানতে চায়। সবাই তখন হেসে উঠল।',
      textEn: 'A friend adds a humorous twist.',
      mood: 'laugh',
      durationMs: 3600,
    },
    {
      seatOffset: 2,
      delayMs: 6700,
      textBn: 'শেষে চালক এসে বলল, রাস্তা ছাড়বেন নাকি গল্প চালাবেন? আর গল্পটা আজও চলে।',
      textEn: 'The table reacts with another joke.',
      mood: 'smile',
      durationMs: 3800,
    },
  ],

  [
    {
      seatOffset: 0,
      delayMs: 0,
      textBn: 'ঈদের জামা পরে এক ভাই কার্ড খেলতে এসে বারবার জামা ঠিক করছিল।—হাহা!',
      textEn: 'A short Bengali baithak story begins.',
      mood: 'talk',
      durationMs: 4200,
    },
    {
      seatOffset: 1,
      delayMs: 3400,
      textBn: 'বন্ধু বলল, জামার যত যত্ন নিচ্ছ, কার্ডের তত নিলে জিততে! সবাই তখন হেসে উঠল।',
      textEn: 'A friend adds a humorous twist.',
      mood: 'laugh',
      durationMs: 3600,
    },
    {
      seatOffset: 2,
      delayMs: 6700,
      textBn: 'সে উত্তর দিল, জামা নতুন, হার পুরোনো অভ্যাস। আর গল্পটা আজও চলে।',
      textEn: 'The table reacts with another joke.',
      mood: 'smile',
      durationMs: 3800,
    },
  ],
];

/** Extra standalone banter lines for random event pools. */
export const EXTRA_ADDA_LINES = [
  'চা ঠান্ডা হওয়ার আগেই দানটা শেষ করো ভাই!',
  'এত হিসাব কষো না, কার্ডও মাঝে মাঝে নিজের মনেই চলে!',
  'এই চাল দেখে পাশের দোকানের বেঞ্চও মনে হয় হাততালি দেবে!',
  'হারলে মন খারাপ করিস না, পরের দানে আবার সুযোগ আছে!',
  'বিস্কুটটা ভাগ করে খাও, একা খেলে কিন্তু আড্ডার নিয়ম ভাঙবে!',
  'আজকের গল্পের চেয়ে কার্ডের চাল বেশি নাটকীয়!',
  'একটু পানি খেয়ে নাও, এত উত্তেজনায় গলা শুকিয়ে গেছে!',
  'দেখি কে আগে চা শেষ করে আর কে আগে দান শেষ করে!',
  'এই কার্ডটা দেখে মনে হচ্ছে পুরোনো বন্ধুর দেখা পেলাম!',
  'তোমার চালের ব্যাখ্যা শুনে মনে হচ্ছে আদালতে সাক্ষ্য দিচ্ছ!',
  'বাহ, একেবারে শান্ত মাথায় কাজটা করলে!',
  'আমার ভাগ্য আজ ছুটিতে গেছে, কাল আবার হাজির হবে!',
  'কার্ড কম, আত্মবিশ্বাস বেশি—এই তো আসল খেলোয়াড়!',
  'একটু হাসাহাসি হোক, খেলা তো বন্ধুত্বের জন্যই!',
  'দোকানদার চা দিতে দিতে আমাদের খেলার ধারাভাষ্য শিখে গেছে!',
  'আস্তে খেলো, তাড়াহুড়ো করলে গল্পের মজাই কমে!',
  'এবার দেখি তোমার পরিকল্পনা কত দূর যায়!',
  'ওই চালটা মনে রাখব, পরের আড্ডায় গল্প হবে!',
  'খেলা জমেছে, কিন্তু চায়ের কেটলি আবার ডাকছে!',
  'আজ কার্ডের ভাগ্য আর মুখের হাসি দুইটাই পরীক্ষা হচ্ছে!',
]; 

const ADDA_MEMORY_KEY = 'dan32_adda_memory_v3';

interface AddaPersistedMemory {
  regularQueue: number[];
  adultQueue: number[];
  lastRegularIdx: number;
  lastAdultIdx: number;
  pickCount: number;
  lineQueues: Record<string, number[]>;
  lastLineIdx: Record<string, number>;
}

let cachedMemory: AddaPersistedMemory | null = null;

function createShuffledIndices(length: number, avoidFirst = -1): number[] {
  const arr = Array.from({ length }, (_, i) => i);
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  if (arr.length > 1 && arr[0] === avoidFirst) {
    const first = arr.shift()!;
    arr.push(first);
  }
  return arr;
}

function loadAddaMemory(): AddaPersistedMemory {
  if (cachedMemory) return cachedMemory;
  const fallback: AddaPersistedMemory = {
    regularQueue: createShuffledIndices(ADDA_STORIES.length),
    adultQueue: createShuffledIndices(ADULT_ADDA_STORIES.length),
    lastRegularIdx: -1,
    lastAdultIdx: -1,
    pickCount: 0,
    lineQueues: {},
    lastLineIdx: {},
  };
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      cachedMemory = fallback;
      return fallback;
    }
    const raw = window.localStorage.getItem(ADDA_MEMORY_KEY);
    if (!raw) {
      cachedMemory = fallback;
      saveAddaMemory(fallback);
      return fallback;
    }
    const parsed = JSON.parse(raw) as Partial<AddaPersistedMemory>;
    const mem: AddaPersistedMemory = {
      regularQueue: Array.isArray(parsed.regularQueue)
        ? parsed.regularQueue.filter((n) => Number.isInteger(n) && n >= 0 && n < ADDA_STORIES.length)
        : [],
      adultQueue: Array.isArray(parsed.adultQueue)
        ? parsed.adultQueue.filter((n) => Number.isInteger(n) && n >= 0 && n < ADULT_ADDA_STORIES.length)
        : [],
      lastRegularIdx: typeof parsed.lastRegularIdx === 'number' ? parsed.lastRegularIdx : -1,
      lastAdultIdx: typeof parsed.lastAdultIdx === 'number' ? parsed.lastAdultIdx : -1,
      pickCount: typeof parsed.pickCount === 'number' ? parsed.pickCount : 0,
      lineQueues:
        parsed.lineQueues && typeof parsed.lineQueues === 'object' ? parsed.lineQueues : {},
      lastLineIdx:
        parsed.lastLineIdx && typeof parsed.lastLineIdx === 'object' ? parsed.lastLineIdx : {},
    };
    if (mem.regularQueue.length === 0) {
      mem.regularQueue = createShuffledIndices(ADDA_STORIES.length, mem.lastRegularIdx);
    }
    if (mem.adultQueue.length === 0) {
      mem.adultQueue = createShuffledIndices(ADULT_ADDA_STORIES.length, mem.lastAdultIdx);
    }
    cachedMemory = mem;
    return mem;
  } catch {
    cachedMemory = fallback;
    return fallback;
  }
}

function saveAddaMemory(mem: AddaPersistedMemory): void {
  cachedMemory = mem;
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(ADDA_MEMORY_KEY, JSON.stringify(mem));
    }
  } catch {
    // Ignore storage quota errors cleanly
  }
}

export function pickRandom<T>(arr: readonly T[], queueKey?: string): T {
  if (!queueKey || arr.length <= 1) {
    return arr[Math.floor(Math.random() * arr.length)];
  }
  const mem = loadAddaMemory();
  const prevIdx = mem.lastLineIdx[queueKey] ?? -1;
  let queue = (mem.lineQueues[queueKey] ?? []).filter(
    (n) => Number.isInteger(n) && n >= 0 && n < arr.length,
  );
  if (queue.length === 0) {
    queue = createShuffledIndices(arr.length, prevIdx);
  }
  const idx = queue.shift()!;
  mem.lineQueues[queueKey] = queue;
  mem.lastLineIdx[queueKey] = idx;
  saveAddaMemory(mem);
  return arr[idx];
}

export function pickAddaCategoryLine(category: keyof typeof ADDA_LINES): AddaPhraseLine {
  return pickRandom(ADDA_LINES[category], `cat:${category}`);
}

export function pickQuickReply(phraseId: string, pool: readonly AddaPhraseLine[]): AddaPhraseLine {
  return pickRandom(pool, `reply:${phraseId}`);
}

/**
 * Persistent non-repeating shuffled story deck across games & sessions:
 * 65 regular Baithak stories + 20 cheeky adult banter stories (85 unique stories),
 * persisted in localStorage so starting a new match or playing all day never repeats!
 */
export function pickNextAddaStory(): AddaStoryBeat[] {
  const mem = loadAddaMemory();
  mem.pickCount += 1;

  // Mix in a cheeky adult banter story ~every 3rd story
  if (mem.pickCount >= 2 && mem.pickCount % 3 === 0) {
    if (mem.adultQueue.length === 0) {
      mem.adultQueue = createShuffledIndices(ADULT_ADDA_STORIES.length, mem.lastAdultIdx);
    }
    const aIdx = mem.adultQueue.shift()!;
    mem.lastAdultIdx = aIdx;
    saveAddaMemory(mem);
    return ADULT_ADDA_STORIES[aIdx];
  }

  if (mem.regularQueue.length === 0) {
    mem.regularQueue = createShuffledIndices(ADDA_STORIES.length, mem.lastRegularIdx);
  }
  const idx = mem.regularQueue.shift()!;
  mem.lastRegularIdx = idx;
  saveAddaMemory(mem);
  return ADDA_STORIES[idx];
}

const USER_CHAT_REPLIES: Array<{
  pattern: RegExp;
  poolKey: string;
  lines: AddaPhraseLine[];
}> = [
  {
    pattern: /চা|নাশতা|সিঙ্গারা|বিস্কুট|পানি|tea|snack|biscuit|water|khaba/i,
    poolKey: 'reply_food',
    lines: [
      {
        textBn: 'একদম ঠিক বলেছ {name}! গরম চা আর সিঙ্গারা ছাড়া আড্ডা জমে নাকি!',
        textEn: 'Spot on {name}! No baithak is complete without hot tea and singaras!',
        mood: 'smile',
      },
      {
        textBn: 'হাহা, তোর কথা শুনেই তো আমার আবার চা খেতে ইচ্ছে করছে!',
        textEn: 'Haha, just hearing you mention it makes me want another cup of tea!',
        mood: 'laugh',
      },
    ],
  },
  {
    pattern: /বড়|২৮|২৯|৩০|৩১|৩২|card|কার্ড|তাস|বুদ্ধি|চাল/i,
    poolKey: 'reply_cards',
    lines: [
      {
        textBn: 'ওই {name}, মুখের কথায় ভয় পাচ্ছি না—বড় কার্ড থাকলে টেবিলে নামিয়ে দেখাও!',
        textEn: 'Hey {name}, big talk does not scare us—drop those big cards on the table!',
        mood: 'laugh',
      },
      {
        textBn: 'হাহা! দেখি শেষ পর্যন্ত কার হাতের কার্ড আসল বাজিমাত করে!',
        textEn: 'Haha! Let us see whose cards actually steal the show at the end!',
        mood: 'smile',
      },
    ],
  },
  {
    pattern: /জিত|হার|পয়েন্ট|স্কোর|বিড|win|lose|bid|score/i,
    poolKey: 'reply_score',
    lines: [
      {
        textBn: 'এত চিন্তা কিসের {name}? আজকের আসরে শেষ হাসি আমরাই হাসব—হাহা!',
        textEn: 'Why worry {name}? Let us see who gets the last laugh tonight—haha!',
        mood: 'laugh',
      },
      {
        textBn: 'চাপ নিও না ভাই, খাতার হিসাব তো এখনো বাকিই আছে!',
        textEn: 'No pressure bro, the ledger still has plenty of rounds to go!',
        mood: 'smile',
      },
    ],
  },
  {
    pattern: /সালাম|হ্যালো|কেমন|ভাই|বন্ধু|hello|hi|hey|bro/i,
    poolKey: 'reply_greet',
    lines: [
      {
        textBn: 'আরে {name} ভাই! একদম ফাটাফাটি আড্ডা হচ্ছে আজ, মন দিয়ে খেলো!',
        textEn: 'Hey {name}! Awesome gathering today—enjoy every trick!',
        mood: 'smile',
      },
      {
        textBn: 'হাহা, তোর সাথে বসে খেলতে সবসময়ই সেরা মজা লাগে রে!',
        textEn: 'Haha, sitting at this table with you is always top-tier fun!',
        mood: 'laugh',
      },
    ],
  },
];

const GENERAL_USER_CHAT_REPLIES: AddaPhraseLine[] = [
  {
    textBn: 'হাহা, একদম খাঁটি কথা বলেছ {name}! আড্ডা জমে ক্ষীর!',
    textEn: 'Haha, well said {name}! The baithak vibes are unmatched!',
    mood: 'laugh',
  },
  {
    textBn: 'বাহ {name}, তোমার কথা শুনে পুরো টেবিল হাসিতে গড়িয়ে পড়ল!',
    textEn: 'Haha {name}, the whole table cracked up at that!',
    mood: 'laugh',
  },
  {
    textBn: 'সত্যি তাই ভাই! এই জন্যেই তো তোমাদের সাথে খেলতে এত ভালো লাগে।',
    textEn: 'True that! That is exactly why playing with you all is so fun.',
    mood: 'smile',
  },
  {
    textBn: 'ওহো, {name} তো আজ দারুণ মেজাজে আছে দেখছি—চালিয়ে যাও!',
    textEn: 'Ooh, {name} is in top form today—keep it going!',
    mood: 'smile',
  },
];

export function generateAiReplyToUserMessage(text: string, senderName: string): AddaPhraseLine {
  const cleanName = senderName.trim() || 'বন্ধু';
  for (const rule of USER_CHAT_REPLIES) {
    if (rule.pattern.test(text)) {
      const picked = pickRandom(rule.lines, rule.poolKey);
      return {
        ...picked,
        textBn: picked.textBn.replace(/\{name\}/g, cleanName),
        textEn: picked.textEn.replace(/\{name\}/g, cleanName),
      };
    }
  }
  const picked = pickRandom(GENERAL_USER_CHAT_REPLIES, 'reply_general');
  return {
    ...picked,
    textBn: picked.textBn.replace(/\{name\}/g, cleanName),
    textEn: picked.textEn.replace(/\{name\}/g, cleanName),
  };
}
