export function Art() {
  const palette = [
    ["#ad93ff", "#6740ea", "#8c67ff"],
    ["#e3d9ff", "#9884db", "#b49cfb"],
    ["#e0fc83", "#96bd3d", "#c3ed57"],
    ["#5f49b8", "#392b80", "#4c389f"],
  ];
  const cube = (x: number, y: number, c: number, key: number) => {
    const tone = palette[c]!;
    return (
      <g
        key={key}
        transform={"translate(" + x + " " + y + ")"}
        strokeLinejoin="round"
        stroke="#19152e"
        strokeWidth="1.5"
      >
        <path d="M0 0 51 26 0 52 -51 26Z" fill={tone[0]} />
        <path d="M-51 26 0 52 0 102 -51 76Z" fill={tone[1]} />
        <path d="M51 26 0 52 0 102 51 76Z" fill={tone[2]} />
        <path d="M-48 26 0 50 48 26M0 53V99" fill="none" stroke="#fff" opacity=".25" />
      </g>
    );
  };
  return (
    <svg className="art" viewBox="0 0 490 270" fill="none" aria-hidden="true">
      <defs>
        <pattern id="grid" width="102" height="52" patternUnits="userSpaceOnUse">
          <path d="M0 0 102 52M102 0 0 52" stroke="#afa1ff" strokeOpacity=".14" strokeWidth=".8" />
        </pattern>
      </defs>
      <path fill="url(#grid)" d="M0 0H490V270H0Z" />
      <g stroke="#b09aff" strokeWidth="1.2" strokeDasharray="3 5">
        <path d="M30 222 108 182 108 79 197 34M370 240 449 200V125L346 72M315 15V95" />
      </g>
      <g fill="#d9ff68">
        <circle cx="30" cy="222" r="3" />
        <circle cx="449" cy="125" r="3" />
        <circle cx="315" cy="15" r="3" />
      </g>
      {[
        [253, 87, 3],
        [202, 113, 3],
        [304, 113, 3],
        [151, 139, 0],
        [355, 139, 1],
        [253, 139, 3],
        [202, 165, 1],
        [304, 165, 0],
        [253, 191, 3],
        [202, 61, 0],
        [304, 61, 0],
        [253, 87, 0],
        [253, 12, 2],
      ].map(([x, y, c], i) => cube(x!, y!, c!, i))}
      <path
        stroke="#27301a"
        strokeWidth="4.4"
        strokeLinecap="round"
        strokeLinejoin="round"
        d="m238 33 -11 5 11 6m30-11 11 5-11 6m-12-15-7 18"
      />
      <path
        stroke="#e4dbff"
        strokeWidth="2"
        strokeLinecap="round"
        d="M190 114v9m5-6v9m5-6v9M321 123l14-7m-14 13 14-7"
      />
      {[
        [124, 40],
        [402, 71],
        [56, 155],
        [407, 230],
      ].map(([x, y], i) => (
        <path
          key={i}
          transform={"translate(" + x + " " + y + ")"}
          d="M0-9Q1-1 9 0Q1 1 0 9Q-1 1-9 0Q-1-1 0-9Z"
          fill={i % 2 ? "#d9ff68" : "#ebe4ff"}
        />
      ))}
    </svg>
  );
}
