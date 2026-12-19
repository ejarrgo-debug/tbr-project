/** Static reference content (not user data): lists, labels and drill library. */
import type { Emirate, Skills } from './types';

export const emirates: Emirate[] = ['Abu Dhabi', 'Dubai', 'Sharjah', 'Ajman', 'Umm Al Quwain', 'Ras Al Khaimah', 'Fujairah', 'Al Ain'];
export const POSITIONS = ['PG', 'SG', 'SF', 'PF', 'C'] as const;
export const VIBE_TAGS = ['Competitive', 'Family', 'Skills lab', 'Fun first', 'Elite pathway', 'Strict', 'Chill'];
export const AGE_GROUPS = ['U8', 'U10', 'U12', 'U14', 'U16', 'U18', 'Adults', 'Women'];
export const FACILITIES = ['Indoor, AC', 'Outdoor, lit', 'Hardwood', 'Acrylic court', 'Gym', 'Strength room', 'Video review room', 'Parents lounge', 'Parking'];
export const COACH_SPECIALTIES = ['Shooting', 'Ball handling', 'Big man', 'Strength', 'IQ and film', 'Defense', 'Youth fundamentals', '1v1 moves', 'Conditioning', 'Goalkeeper-style reflexes'];
export const LANGUAGES = ['English', 'Arabic', 'Hindi', 'Urdu', 'French', 'Tagalog', 'Russian', 'Serbian'];
export const GROUP_KINDS = ['Shooting clinic', 'Small group', '1v1 lab', 'Open run with coach', 'Conditioning', 'Fundamentals', 'Film + court'];
export const RUN_FORMATS = ['3v3', '4v4', '5v5', '1v1 ladder'];
export const RUN_LEVELS = ['Open', '1200+', '1400+', 'U16', 'U18', 'Women'];
export const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
export const NATIONALITIES = ['United Arab Emirates', 'Egypt', 'Jordan', 'Lebanon', 'Syria', 'Palestine', 'Saudi Arabia', 'Sudan', 'Morocco', 'Tunisia', 'India', 'Pakistan', 'Philippines', 'Nigeria', 'United Kingdom', 'United States', 'Serbia', 'Other'];

export const SKILL_LABELS: Record<keyof Skills, string> = { scoring: 'Scoring', handles: 'Handles', shooting: 'Shooting', defense: 'Defense', athleticism: 'Athleticism', iq: 'Basketball IQ' };

export const DRILLS: Record<keyof Skills, { name: string; mins: number; detail: string }[]> = {
  scoring: [{ name: 'Mikan + reverse series', mins: 8, detail: '5 minutes each hand, then 3 minutes of reverse finishes. Soft touch off the glass.' }, { name: 'Pull-up from the elbow', mins: 10, detail: 'Attack one dribble, stop on balance, 5 makes from each elbow.' }],
  handles: [{ name: 'Two-ball stationary series', mins: 8, detail: 'Pound, alternate, cross. Eyes up. 45 seconds per move.' }, { name: 'Cone change-of-pace', mins: 10, detail: 'Five cones, hesitation then burst. Record the time, beat it next week.' }],
  shooting: [{ name: 'Form shooting, close range', mins: 8, detail: 'One hand, 10 makes from 3 spots. Elbow under the ball, follow through.' }, { name: 'Spot-up 5-spot x 5', mins: 12, detail: 'Five spots, five shots each. Log your makes, aim to add one every week.' }],
  defense: [{ name: 'Defensive slide + closeout', mins: 8, detail: 'Baseline to elbow slides, then sprint and chop-step closeouts.' }, { name: 'Shell drill (with friends)', mins: 12, detail: '4v4 positioning, talk every rotation.' }],
  athleticism: [{ name: 'Jump and landing mechanics', mins: 8, detail: 'Box jumps, soft landings, 3 x 6. Quality over height.' }, { name: 'Sprint intervals', mins: 10, detail: '6 x 3/4 court sprints, walk back. Stop if form breaks.' }],
  iq: [{ name: 'Film: one game, one question', mins: 15, detail: 'Watch one of your games and note every decision you would change.' }, { name: 'Read-the-help drill', mins: 10, detail: '2v2 with a coach or friend calling the read before the pass.' }],
};

export const BASICS = [
  { name: 'Ball handling warm-up', mins: 8, detail: 'Pound, crossover and between-the-legs, 45 seconds each, eyes up.' },
  { name: 'Form shooting', mins: 10, detail: 'One hand, close range, 10 makes from each of 3 spots.' },
  { name: 'Free throws', mins: 8, detail: 'Two sets of 10, same routine every shot. Log your makes.' },
];

export const PRESET_TESTS = [
  { name: 'Vertical jump', unit: 'cm', lowerIsBetter: false },
  { name: 'Lane agility', unit: 's', lowerIsBetter: true },
  { name: '3/4 court sprint', unit: 's', lowerIsBetter: true },
  { name: 'Spot-up 3PT (of 25)', unit: '', lowerIsBetter: false },
  { name: 'Free throws (of 20)', unit: '', lowerIsBetter: false },
];
