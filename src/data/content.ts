import type { GameId } from '../state'

export const theme = {
  id: 'cultural-heritage' as const,
  titleZh: '中秋夜游',
  titleEn: 'Moon Festival Night',
  tagline: 'Learn Chinese Mid-Autumn culture by playing — not by reading a wall of text.',
  learnNote:
    'Theme: Cultural heritage. One festival night, three places, three ways to feel why Mid-Autumn matters.',
}

export const places: Record<
  GameId,
  {
    zh: string
    en: string
    blurb: string
    learn: string
    thresholds: [number, number, number]
  }
> = {
  lantern: {
    zh: '飞灯',
    en: 'Lantern Rise',
    blurb: 'Heat your sky lantern and ride the wind to the moon.',
    learn:
      'Sky lanterns (孔明灯) carry wishes upward. On Mid-Autumn night, families watch the moon and send hopes into the sky.',
    thresholds: [600, 1200, 1800],
  },
  mooncake: {
    zh: '月饼节拍',
    en: 'Mooncake Beat',
    blurb: 'Catch fillings on the beat and press a perfect mooncake.',
    learn:
      'Mooncakes (月饼) are round like the full moon — a symbol of reunion (团圆). Lotus seed and salted yolk are classic fillings.',
    thresholds: [500, 1200, 2000],
  },
  riddle: {
    zh: '灯谜冲刺',
    en: 'Riddle Rush',
    blurb: 'Snap answers before the lantern drifts away.',
    learn:
      'Lantern riddles (灯谜) hang from festival lanterns. Solving them is a joyful Mid-Autumn tradition — quick thinking, shared smiles.',
    thresholds: [500, 1100, 1800],
  },
}

export type Riddle = {
  prompt: string
  choices: [string, string, string]
  answer: 0 | 1 | 2
  tip: string
}

export const riddles: Riddle[] = [
  {
    prompt: 'What shape are traditional mooncakes meant to echo?',
    choices: ['The full moon', 'A mountain peak', 'A dragon boat'],
    answer: 0,
    tip: 'Round = reunion under one moon.',
  },
  {
    prompt: '中秋节 is celebrated when the moon is…',
    choices: ['New and dark', 'Full and bright', 'Half and rainy'],
    answer: 1,
    tip: 'The 15th day of the 8th lunar month.',
  },
  {
    prompt: 'Families gather on Mid-Autumn night mainly to…',
    choices: ['Race dragon boats', 'Reunite and share food', 'Plant rice seedlings'],
    answer: 1,
    tip: '团圆 — coming back together — is the heart of the festival.',
  },
  {
    prompt: 'A classic mooncake filling is…',
    choices: ['Lotus seed paste', 'Wasabi cream', 'Tomato jam'],
    answer: 0,
    tip: 'Lotus paste + salted egg yolk is a beloved combo.',
  },
  {
    prompt: '灯谜 are…',
    choices: ['Fireworks recipes', 'Riddles on lanterns', 'Tea ceremonies'],
    answer: 1,
    tip: 'Guess the answer, lift the lantern slip, celebrate!',
  },
  {
    prompt: 'Chang’e (嫦娥) is linked to Mid-Autumn as…',
    choices: ['The moon goddess in legend', 'A dumpling chef', 'A martial arts master'],
    answer: 0,
    tip: 'Her story is told when people gaze at the moon.',
  },
  {
    prompt: 'Why do people gift mooncakes?',
    choices: ['To wish reunion and goodwill', 'To start a sports match', 'To mark a harvest tax'],
    answer: 0,
    tip: 'Sharing sweets shares the wish to meet again.',
  },
  {
    prompt: 'The Chinese word 团圆 means…',
    choices: ['Quiet study', 'Family reunion', 'Night market'],
    answer: 1,
    tip: 'It is the emotional keyword of Mid-Autumn.',
  },
  {
    prompt: 'Paper sky lanterns are also called…',
    choices: ['孔明灯 Kongming lanterns', 'Silk road maps', 'Opera masks'],
    answer: 0,
    tip: 'Named after Zhuge Liang in popular lore.',
  },
  {
    prompt: 'Looking at the moon together teaches…',
    choices: ['Distance and longing can still connect us', 'Only emperors may celebrate', 'Festivals need no food'],
    answer: 0,
    tip: 'One moon, many rooftops — a shared sky.',
  },
]

export const mooncakeLanes = [
  { id: 0, zh: '莲蓉', en: 'Lotus', key: 'A', color: '#f0c14b' },
  { id: 1, zh: '豆沙', en: 'Bean', key: 'S', color: '#c4784a' },
  { id: 2, zh: '蛋黄', en: 'Yolk', key: 'D', color: '#ffd36b' },
  { id: 3, zh: '压模', en: 'Press', key: 'F', color: '#3ecf9a' },
] as const
