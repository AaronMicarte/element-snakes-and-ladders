import type { AvatarAccessory, AvatarArchetype } from '../game/types';

interface PlayerAvatarProps {
  archetype: AvatarArchetype;
  color: string;
  accessory?: AvatarAccessory;
  size?: number;
  className?: string;
  ring?: boolean;
  label?: string;
}

function renderArchetype(archetype: AvatarArchetype) {
  switch (archetype) {
    case 'flask':
      return (
        <g>
          {/* Neck & lip */}
          <rect x="27" y="13" width="10" height="4" rx="2" fill="#f8fbfa" stroke="#12343b" strokeWidth="2" />
          <path
            d="M28.5 17v9L19 45.5A4 4 0 0 0 22.6 51h18.8A4 4 0 0 0 45 45.5L35.5 26v-9z"
            fill="#f8fbfa"
            stroke="#12343b"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          {/* Liquid fill */}
          <path
            d="M24 37.5h16l4 8a2.2 2.2 0 0 1-2 3.2H22a2.2 2.2 0 0 1-2-3.2z"
            fill="#e8f5f2"
            opacity="0.7"
          />
          <circle cx="28" cy="43.5" r="2" fill="#12343b" opacity="0.22" />
          <circle cx="36" cy="45" r="1.4" fill="#12343b" opacity="0.22" />
          {/* Cute eyes */}
          <circle cx="27.5" cy="33.5" r="2" fill="#12343b" />
          <circle cx="36.5" cy="33.5" r="2" fill="#12343b" />
          <path d="M29.5 39.2q2.5 2 5 0" fill="none" stroke="#12343b" strokeWidth="1.8" strokeLinecap="round" />
        </g>
      );
    case 'atom':
      return (
        <g>
          <ellipse cx="32" cy="32" rx="18" ry="8" transform="rotate(-35 32 32)" fill="none" stroke="#f8fbfa" strokeWidth="2.6" />
          <ellipse cx="32" cy="32" rx="18" ry="8" transform="rotate(35 32 32)" fill="none" stroke="#f8fbfa" strokeWidth="2.6" />
          <ellipse cx="32" cy="32" rx="18" ry="7.5" transform="rotate(90 32 32)" fill="none" stroke="#f8fbfa" strokeWidth="2.2" opacity="0.85" />
          <circle cx="32" cy="32" r="9.5" fill="#f8fbfa" stroke="#12343b" strokeWidth="2.2" />
          <circle cx="28.7" cy="31" r="1.8" fill="#12343b" />
          <circle cx="35.3" cy="31" r="1.8" fill="#12343b" />
          <path d="M29.2 35.4q2.8 2 5.6 0" fill="none" stroke="#12343b" strokeWidth="1.7" strokeLinecap="round" />
          <circle cx="47" cy="22" r="2.8" fill="#fef08a" stroke="#12343b" strokeWidth="1.5" />
          <circle cx="17" cy="42" r="2.5" fill="#fef08a" stroke="#12343b" strokeWidth="1.5" />
        </g>
      );
    case 'owl':
      return (
        <g>
          {/* Ears */}
          <path d="M18 22l5-7 5 6zM46 22l-5-7-5 6z" fill="#f8fbfa" stroke="#12343b" strokeWidth="2" strokeLinejoin="round" />
          {/* Head & body */}
          <ellipse cx="32" cy="34" rx="15" ry="16" fill="#f8fbfa" stroke="#12343b" strokeWidth="2.2" />
          {/* Belly */}
          <ellipse cx="32" cy="42" rx="9" ry="6.5" fill="#d9ece8" />
          {/* Eye sockets */}
          <circle cx="25.5" cy="29.5" r="5" fill="#e6f2ef" stroke="#12343b" strokeWidth="1.8" />
          <circle cx="38.5" cy="29.5" r="5" fill="#e6f2ef" stroke="#12343b" strokeWidth="1.8" />
          <circle cx="25.5" cy="29.5" r="2.2" fill="#12343b" />
          <circle cx="38.5" cy="29.5" r="2.2" fill="#12343b" />
          {/* Beak */}
          <path d="M29.5 33.5l2.5 4 2.5-4z" fill="#ebb65a" stroke="#12343b" strokeWidth="1.5" strokeLinejoin="round" />
        </g>
      );
    case 'beaker':
      return (
        <g>
          <path
            d="M19 18h26l-1.5 3v25a4 4 0 0 1-4 4H24.5a4 4 0 0 1-4-4V21z"
            fill="#f8fbfa"
            stroke="#12343b"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          {/* Graduation marks */}
          <path d="M24 27h4M24 33h3M24 39h4" stroke="#12343b" strokeWidth="1.6" strokeLinecap="round" opacity="0.55" />
          {/* Bubbles on top */}
          <circle cx="27" cy="15" r="3" fill="#f8fbfa" stroke="#12343b" strokeWidth="1.7" />
          <circle cx="35" cy="13.5" r="3.6" fill="#f8fbfa" stroke="#12343b" strokeWidth="1.7" />
          {/* Face */}
          <circle cx="29" cy="34" r="2" fill="#12343b" />
          <circle cx="37.5" cy="34" r="2" fill="#12343b" />
          <path d="M30.5 40q2.8 2 5.6 0" fill="none" stroke="#12343b" strokeWidth="1.8" strokeLinecap="round" />
        </g>
      );
    case 'crystal':
      return (
        <g>
          <polygon
            points="32,12 46,24 41,49 23,49 18,24"
            fill="#f8fbfa"
            stroke="#12343b"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <polygon points="32,12 46,24 32,29 18,24" fill="#d9ece8" opacity="0.9" />
          <line x1="32" y1="12" x2="32" y2="29" stroke="#12343b" strokeWidth="1.4" opacity="0.4" />
          <line x1="18" y1="24" x2="46" y2="24" stroke="#12343b" strokeWidth="1.4" opacity="0.4" />
          <circle cx="27.5" cy="35" r="2" fill="#12343b" />
          <circle cx="36.5" cy="35" r="2" fill="#12343b" />
          <path d="M29.5 41q2.5 1.8 5 0" fill="none" stroke="#12343b" strokeWidth="1.8" strokeLinecap="round" />
        </g>
      );
    case 'magnet':
      return (
        <g>
          <path
            d="M19 18v15a13 13 0 0 0 26 0V18h-8.5v15a4.5 4.5 0 0 1-9 0V18z"
            fill="#f8fbfa"
            stroke="#12343b"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <rect x="19" y="18" width="8.5" height="6.5" fill="#d1dde0" stroke="#12343b" strokeWidth="1.8" />
          <rect x="36.5" y="18" width="8.5" height="6.5" fill="#d1dde0" stroke="#12343b" strokeWidth="1.8" />
          <circle cx="28" cy="38" r="1.9" fill="#12343b" />
          <circle cx="36" cy="38" r="1.9" fill="#12343b" />
          <path d="M29.5 42.3q2.5 1.6 5 0" fill="none" stroke="#12343b" strokeWidth="1.7" strokeLinecap="round" />
        </g>
      );
    case 'molecule':
      return (
        <g>
          <line x1="32" y1="32" x2="19" y2="19" stroke="#f8fbfa" strokeWidth="4.5" strokeLinecap="round" />
          <line x1="32" y1="32" x2="45" y2="19" stroke="#f8fbfa" strokeWidth="4.5" strokeLinecap="round" />
          <line x1="32" y1="32" x2="32" y2="49" stroke="#f8fbfa" strokeWidth="4.5" strokeLinecap="round" />
          <circle cx="19" cy="19" r="6.2" fill="#e6f2ef" stroke="#12343b" strokeWidth="2" />
          <circle cx="45" cy="19" r="6.2" fill="#e6f2ef" stroke="#12343b" strokeWidth="2" />
          <circle cx="32" cy="49" r="5.5" fill="#e6f2ef" stroke="#12343b" strokeWidth="2" />
          <circle cx="32" cy="32" r="10.5" fill="#f8fbfa" stroke="#12343b" strokeWidth="2.2" />
          <circle cx="28.3" cy="30.8" r="1.8" fill="#12343b" />
          <circle cx="35.7" cy="30.8" r="1.8" fill="#12343b" />
          <path d="M29.2 35.4q2.8 1.9 5.6 0" fill="none" stroke="#12343b" strokeWidth="1.8" strokeLinecap="round" />
        </g>
      );
    case 'flame':
      return (
        <g>
          <path
            d="M32 13c3 6 12 12 12 23a12 12 0 0 1-24 0c0-6 3.5-10 6-13 0 3 2 5 3.5 5 1.5-5 1.5-9.5 2.5-15z"
            fill="#f8fbfa"
            stroke="#12343b"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <path
            d="M32 25c2.2 3.8 6 7 6 12a6 6 0 0 1-12 0c0-3.5 2.5-7 6-12z"
            fill="#fde68a"
            opacity="0.7"
          />
          <circle cx="28" cy="36.5" r="2" fill="#12343b" />
          <circle cx="36" cy="36.5" r="2" fill="#12343b" />
          <path d="M29.5 41.5q2.5 1.8 5 0" fill="none" stroke="#12343b" strokeWidth="1.8" strokeLinecap="round" />
        </g>
      );
  }
}

function renderAccessory(accessory: AvatarAccessory) {
  switch (accessory) {
    case 'goggles':
      return (
        <g>
          <rect x="19" y="25" width="11" height="7" rx="3" fill="rgba(168,230,240,0.45)" stroke="#12343b" strokeWidth="2" />
          <rect x="34" y="25" width="11" height="7" rx="3" fill="rgba(168,230,240,0.45)" stroke="#12343b" strokeWidth="2" />
          <line x1="30" y1="28.5" x2="34" y2="28.5" stroke="#12343b" strokeWidth="2" />
        </g>
      );
    case 'crown':
      return (
        <path
          d="M20 15l2.5-8 6 5 3.5-6.5 3.5 6.5 6-5L44 15z"
          fill="#f4c44e"
          stroke="#12343b"
          strokeWidth="1.9"
          strokeLinejoin="round"
        />
      );
    case 'bowtie':
      return (
        <g>
          <path d="M23 47l9 4-9 4zM41 47l-9 4 9 4z" fill="#f4c44e" stroke="#12343b" strokeWidth="1.6" strokeLinejoin="round" />
          <circle cx="32" cy="51" r="2.6" fill="#be3a56" stroke="#12343b" strokeWidth="1.4" />
        </g>
      );
    case 'cap':
      return (
        <g>
          <polygon points="32,4 48,11 32,17 16,11" fill="#12343b" stroke="#f8fbfa" strokeWidth="1.2" strokeLinejoin="round" />
          <path d="M23 14v5c0 2 18 2 18 0v-5" fill="#12343b" />
          <line x1="46" y1="11" x2="46" y2="20" stroke="#f4c44e" strokeWidth="2" strokeLinecap="round" />
        </g>
      );
    case 'halo':
      return (
        <ellipse
          cx="32"
          cy="9"
          rx="11"
          ry="3.6"
          fill="none"
          stroke="#fde047"
          strokeWidth="3"
        />
      );
    case 'leaf':
      return (
        <g>
          <path d="M32 14c1-6 8-9 12-7-1 5-6 9-12 7z" fill="#4ade80" stroke="#12343b" strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M32 14c-1-4-3-6-5-7" fill="none" stroke="#12343b" strokeWidth="1.6" strokeLinecap="round" />
        </g>
      );
    case 'none':
    default:
      return null;
  }
}

export function PlayerAvatar({
  archetype,
  color,
  accessory = 'none',
  size = 40,
  className = '',
  ring = true,
  label,
}: PlayerAvatarProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      className={className}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      <circle
        cx="32"
        cy="32"
        r="29.5"
        fill={color}
        stroke={ring ? '#ffffff' : 'rgba(18,52,59,0.22)'}
        strokeWidth={ring ? '3' : '1.5'}
      />
      <circle cx="32" cy="32" r="26" fill="rgba(255,255,255,0.08)" />
      {renderArchetype(archetype)}
      {renderAccessory(accessory)}
    </svg>
  );
}
