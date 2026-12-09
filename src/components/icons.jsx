const base = { fill: 'none', 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true' };

export const Chevron = ({ dir = 'left', color = '#1d4ed8', size = 22 }) => (
  <svg {...base} width={size} height={size} viewBox="0 0 24 24" stroke={color} stroke-width="2.2">
    <path d={dir === 'left' ? 'M15 6l-6 6 6 6' : 'M9 6l6 6-6 6'} />
  </svg>
);

export const Check = ({ color = '#15803d', size = 16 }) => (
  <svg {...base} width={size} height={size} viewBox="0 0 24 24" stroke={color} stroke-width="2.4">
    <circle cx="12" cy="12" r="10" /><path d="M7.5 12.5l3 3 6-6" />
  </svg>
);

export const CalendarLogo = () => (
  <svg {...base} width="22" height="22" viewBox="0 0 24 24" stroke="#ffffff" stroke-width="2">
    <rect x="3" y="4" width="18" height="17" rx="2" /><path d="M3 9h18M8 2v4M16 2v4" />
  </svg>
);

const PATHS = {
  ride: <><circle cx="5.5" cy="17" r="3.5" /><circle cx="18.5" cy="17" r="3.5" /><path d="M5.5 17l4-7h6l3 7M9.5 10L8 6.5h-2M15.5 10l-3 7h-7" /></>,
  run: <><circle cx="14" cy="4.5" r="1.8" /><path d="M7 21l3-6 3 2.5V22M10 15l1.5-6.5L8 10l-2 3M11.5 8.5l3.5 2 2.5-1.5M13 17.5l4 .5" /></>,
  swim: <><path d="M2 18c2 0 2-1.5 4-1.5S8 18 10 18s2-1.5 4-1.5 2 1.5 4 1.5 2-1.5 4-1.5" /><path d="M7 14l4-5 3 2.5 3-3" /><circle cx="17" cy="6" r="1.8" /></>,
  strength: <><path d="M6 8v8M18 8v8M3 10v4M21 10v4M6 12h12" /></>,
  ski: <><circle cx="15" cy="4.5" r="1.8" /><path d="M4 20l16-5M9 17l2-6 4 1 1 4M11 11l-3-1" /></>,
  other: <><path d="M3 12h4l3-7 4 14 3-7h4" /></>,
  flag: <><path d="M5 21V4M5 4h11l-2 4 2 4H5" /></>,
  note: <><path d="M5 4h14v16H5zM9 9h6M9 13h6" /></>,
};

export function sportKind(type = '') {
  if (/Ride|Cycl|Velo/i.test(type)) return 'ride';
  if (/Run|Walk|Hike/i.test(type)) return 'run';
  if (/Swim/i.test(type)) return 'swim';
  if (/Weight|Strength|Workout|Yoga|Pilates|Crossfit/i.test(type)) return 'strength';
  if (/Ski|Skate|Snow/i.test(type)) return 'ski';
  return 'other';
}

export const SportIcon = ({ type, kind, color = '#1d4ed8', size = 22 }) => (
  <svg {...base} width={size} height={size} viewBox="0 0 24 24" stroke={color} stroke-width="1.8">
    {PATHS[kind || sportKind(type)]}
  </svg>
);
