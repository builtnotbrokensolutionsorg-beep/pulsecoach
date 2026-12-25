/**
 * Biscuit, the little companion. An original creature drawn for PulseCoach.
 * Biscuit is only ever glad to see you: there is deliberately no sad or cross face.
 */
export type BuddyMood = "hello" | "cheer" | "morning";

export function Buddy({ mood = "hello", className = "h-28 w-28" }: { mood?: BuddyMood; className?: string }) {
  const cheering = mood === "cheer";
  return (
    <svg viewBox="0 0 120 120" role="img" aria-label={`Biscuit, ${cheering ? "cheering for you" : "smiling at you"}`} data-mood={mood} className={`shrink-0 ${cheering ? "buddy-jump" : "buddy-bob"} ${className}`}>
      {mood === "morning" && (
        <g stroke="#f2a91f" strokeWidth="3" strokeLinecap="round">
          <circle cx="98" cy="22" r="10" fill="#ffd25e" stroke="none" />
          <path d="M98 4v4M112 8l-3 3M116 22h-4M84 8l3 3" />
        </g>
      )}
      {cheering && (
        <g>
          <path d="M14 22l3 7 7 3-7 3-3 7-3-7-7-3 7-3zM102 14l2 6 6 2-6 2-2 6-2-6-6-2 6-2z" fill="#ffc53d" />
          <circle cx="32" cy="10" r="3" fill="#e2664a" />
          <circle cx="112" cy="46" r="3" fill="#8a7bd8" />
          <circle cx="8" cy="52" r="2.5" fill="#3f9e8f" />
        </g>
      )}
      <ellipse cx="60" cy="112" rx="32" ry="5" fill="#273142" opacity="0.12" />
      {/* Tail */}
      <path d="M90 92c14 0 18-14 8-18" fill="none" stroke="#3f9e8f" strokeWidth="9" strokeLinecap="round" />
      {/* Floppy ears */}
      <path d="M38 36C16 24 8 46 16 62c6 11 17 3 24-14z" fill="#3f9e8f" />
      <path d="M82 36c22-12 30 10 22 26-6 11-17 3-24-14z" fill="#3f9e8f" />
      {/* Feet */}
      <ellipse cx="45" cy="106" rx="12" ry="7" fill="#3f9e8f" />
      <ellipse cx="75" cy="106" rx="12" ry="7" fill="#3f9e8f" />
      {/* Body and tummy */}
      <path d="M60 24c27 0 38 24 38 47 0 26-17 37-38 37S22 97 22 71c0-23 11-47 38-47z" fill="#66c3b3" />
      <ellipse cx="60" cy="86" rx="23" ry="19" fill="#fdf0d8" />
      {/* Arms: up in the air when cheering, one waving in the morning */}
      {[
        { colour: "#2f7f73", width: 13 },
        { colour: "#7fd3c3", width: 8 },
      ].map(({ colour, width }) => (
        <g key={colour} stroke={colour} strokeWidth={width} strokeLinecap="round" fill="none">
          <path d={cheering ? "M32 76C20 72 10 60 10 44" : "M30 76c-7 5-9 12-6 17"} />
          <path d={cheering ? "M88 76c12-4 22-16 22-32" : mood === "morning" ? "M90 74c11-1 18-10 17-21" : "M90 76c7 5 9 12 6 17"} />
        </g>
      ))}
      {/* Face */}
      {cheering ? (
        <g fill="none" stroke="#273142" strokeWidth="3.5" strokeLinecap="round">
          <path d="M40 56q6-8 12 0M68 56q6-8 12 0" />
        </g>
      ) : (
        <g>
          <circle cx="46" cy="55" r="7" fill="#273142" />
          <circle cx="74" cy="55" r="7" fill="#273142" />
          <circle cx="48.5" cy="52.5" r="2.4" fill="#fff" />
          <circle cx="76.5" cy="52.5" r="2.4" fill="#fff" />
        </g>
      )}
      <ellipse cx="36" cy="66" rx="6" ry="4" fill="#f4977f" opacity="0.75" />
      <ellipse cx="84" cy="66" rx="6" ry="4" fill="#f4977f" opacity="0.75" />
      {cheering ? (
        <path d="M49 64q11 18 22 0z" fill="#8c2f22" stroke="#273142" strokeWidth="2.5" strokeLinejoin="round" />
      ) : (
        <path d="M51 66q9 9 18 0" fill="none" stroke="#273142" strokeWidth="3.5" strokeLinecap="round" />
      )}
      {/* Scarf with a little sun */}
      <path d="M32 76q28 14 56 0" fill="none" stroke="#b84a30" strokeWidth="6" strokeLinecap="round" />
      <circle cx="60" cy="86" r="5" fill="#ffc53d" />
    </svg>
  );
}
