import React, { useEffect, useState, useRef } from "react";
import Svg, { Circle, Path, Rect } from "react-native-svg";

const cast = [
  ["M94 47Q128 20 165 35", "M165 35L172 69", 172, 69],
  ["M94 47Q128 25 165 43", "M165 43L172 74", 172, 74],
  ["M94 47Q124 15 152 24", "M152 24L165 54", 165, 54],
  ["M94 47Q111 5 138 11", "M138 11L154 32", 154, 32],
  ["M94 47Q115 4 143 15", "M143 15L166 29", 166, 29],
  ["M94 47Q121 8 154 23", "M154 23L179 41", 179, 41],
  ["M94 47Q127 17 163 30", "M163 30L183 59", 183, 59],
  ["M94 47Q128 23 165 40", "M165 40L176 71", 176, 71],
] as const;
const flames = [
  "M101 74Q88 58 115 34L113 50Q133 35 126 11Q164 51 144 75Z",
  "M102 74Q91 61 107 40L116 51Q105 30 137 16Q130 34 147 48L149 35Q160 65 143 74Z",
  "M102 74Q84 52 113 31Q110 51 122 42L126 19Q145 33 137 48L150 39Q162 68 143 74Z",
];
export function Vignette({
  active,
  taps,
  name,
}: {
  active: boolean;
  taps: number;
  name: string;
}) {
  const [tick, step] = useState(0),
    [beat, mark] = useState(-20),
    prev = useRef(taps);
  useEffect(() => {
    if (!active) return;
    const id = setInterval(() => step((v) => v + 1), 140);
    return () => clearInterval(id);
  }, [active]);
  useEffect(() => {
    if (prev.current !== taps) {
      prev.current = taps;
      mark(tick);
    }
  }, [taps, tick]);
  const age = tick - beat,
    phase = tick % 8,
    bob = [0, 1, 2, 1, 0, -1, -2, -1][phase];
  const [rod, line, x, y] = cast[age < 8 ? age : 0];
  const cy = age < 8 ? y : y + bob;
  return (
    <Svg width={250} height={94} viewBox="0 0 250 94">
      <Rect
        width={250}
        height={94}
        rx={16}
        fill={
          name === "Fishing"
            ? "#213951"
            : name === "Campfire"
              ? "#211d39"
              : "#111932"
        }
      />
      <Path
        fill="#ffedb5"
        d="M24 14h2v2h-2zM59 23h2v2h-2zM167 11h2v2h-2zM211 28h2v2h-2zM190 35h1v1h-1zM112 11h1v1h-1z"
      />
      {name === "Fishing" ? (
        <>
          <Circle cx={205} cy={33} r={19} fill="#ffa27a" />
          <Path
            d="M0 36L29 24L69 47L101 33L152 53L198 39L217 46L250 25V70H0Z"
            fill="#476571"
          />
          <Path
            d="M0 45L36 36L101 57L164 49L180 56L250 41V67H0Z"
            fill="#2c515b"
          />
          <Rect x={0} y={58} width={250} height={24} fill="#327481" />
          <Path
            d="M187 60H222M197 65H216M194 69H209M198 75H206M201 80H208"
            stroke="#ffc882"
            strokeWidth={2}
          />
          <Path
            d={
              "M" + (122 + bob) + " 74h15m-23 6h10m74 6h21m-170 -9h11m50 -12h18"
            }
            stroke="#9fd3c9"
            strokeWidth={2}
          />
          <Path
            d="M0 55H98V62H0ZM20 62H27V83H20ZM76 62H84V87H76Z"
            fill="#593d39"
          />
          <Path
            d="M0 55H97M21 63V78M77 63V80"
            stroke="#c69065"
            strokeWidth={2}
          />
          <Path
            d="M72 52L93 56L96 67M76 53L85 59L86 69"
            fill="none"
            stroke="#19283d"
            strokeWidth={6}
          />
          <Path d="M65 53L69 39L79 34L86 52Z" fill="#f79159" />
          <Circle cx={78} cy={30} r={8} fill="#ffd1a0" />
          <Path d="M66 31L71 21H82L86 27H93V30Z" fill="#ffce65" />
          <Path d="M68 30H77V34H74V39H68Z" fill="#3b3042" />
          <Circle cx={83} cy={32} r={1} fill="#121b30" />
          <Path d={rod} stroke="#f5ce8c" strokeWidth={2} fill="none" />
          <Path d={line} stroke="#c8ede4" fill="none" />
          <Path
            d="M77 42L85 48L94 47"
            stroke="#ffc487"
            strokeWidth={5}
            strokeLinecap="round"
            fill="none"
          />
          <Circle cx={x} cy={cy} r={3} fill="#ff674e" />
          {age >= 2 && age <= 6 ? (
            <Path
              d={
                "M" +
                x +
                " " +
                cy +
                "q-11 0 -4 12l-5 6 7 -2 5 4 -1 -7q10 -10 -2 -13"
              }
              fill="#8af4dc"
            />
          ) : (
            <Path
              d={"M" + (x - 9 - bob) + " 75h" + (18 + 2 * bob)}
              stroke="#d6f7e7"
            />
          )}
        </>
      ) : name === "Campfire" ? (
        <>
          <Path
            d="M10 74L34 22L56 74H45L62 42L79 74H165L190 28L209 74H199L217 36L236 74Z"
            fill="#374560"
          />
          <Circle cx={124} cy={60} r={33 + bob} fill="#eb7636" opacity={0.15} />
          <Path d={flames[[0, 1, 2, 1, 0, 2, 1, 2][phase]]} fill="#ff8145" />
          <Path
            d={
              phase % 2
                ? "M110 70Q111 54 127 44L128 56L138 49L138 70Z"
                : "M107 70L124 41L131 55L140 52L136 70Z"
            }
            fill="#ffda72"
          />
          <Path
            d="M93 80L153 71M100 71L148 81"
            stroke="#ab5842"
            strokeWidth={8}
            strokeLinecap="round"
          />
          {[0, 1, 2, 3].map((i) => (
            <Circle
              key={i}
              cx={98 + i * 16 + bob}
              cy={
                age < 8 ? 65 - age * 8 + i * 2 : 41 - ((tick + i * 3) % 10) * 3
              }
              r={age < 8 ? 2 : 1}
              fill="#ffdf8c"
            />
          ))}
        </>
      ) : (
        <>
          <Circle cx={125} cy={47} r={32} fill="#4878d9" />
          <Path
            d="M96 35Q118 24 135 43T154 45M98 60Q109 48 125 63L137 69"
            stroke="#8bd8fb"
            strokeWidth={7}
            fill="none"
          />
          <Path
            d="M94 29Q69 76 132 73Q146 72 154 60Q128 93 102 69Q86 54 94 29"
            fill="#2c4da4"
          />
          <Path
            d="M95 33C-10 71 53 95 145 64C229 36 226 4 153 24"
            stroke="#f2ddba"
            strokeWidth={2}
            fill="none"
          />
          {[
            [184, 19],
            [155, 29],
            [125, 46],
            [80, 60],
            [51, 73],
            [85, 72],
            [152, 60],
            [192, 38],
          ].map(([cx, cy], i) =>
            i === phase ? (
              <Circle
                key={i}
                cx={cx}
                cy={cy}
                r={age < 6 ? 7 : 4}
                fill="#fff1bf"
              />
            ) : null,
          )}
          {age < 6 && (
            <Circle
              cx={125}
              cy={47}
              r={34 + age * 2}
              stroke="#c4f1ff"
              fill="none"
              opacity={1 - age / 6}
            />
          )}
        </>
      )}
    </Svg>
  );
}
