const buildingFaces = {
  amber: { front: "#aa7951", roof: "#dfad75", side: "#855c40" },
  green: { front: "#57775b", roof: "#82a87d", side: "#435f49" },
  purple: { front: "#635c83", roof: "#9990bd", side: "#504b6d" },
  blue: { front: "#506b84", roof: "#7da5c3", side: "#3e566d" },
  red: { front: "#925e58", roof: "#c17a6d", side: "#704843" },
};

function ArchitectureDetails({ building }) {
  const { architecture, x, width, height } = building;
  const y = building.y - height;
  if (["hospital", "clinic"].includes(architecture)) {
    return (
      <g className="signature-detail">
        <rect
          x={x - width * 0.32}
          y={y + height * 0.4}
          width="16"
          height="7"
          fill="#fff2e9"
        />
        <rect
          x={x - width * 0.21}
          y={y + height * 0.33}
          width="7"
          height="21"
          fill="#fff2e9"
        />
        <path
          d={`M${x - width * 0.45} ${building.y - 28} h${width * 0.9} v22 h-${width * 0.9}Z`}
          fill="#f3eee5"
          stroke="#d5b8ac"
        />
        <path
          d={`M${x - width * 0.35} ${building.y - 28} v22 M${x} ${building.y - 28} v22 M${x + width * 0.35} ${building.y - 28} v22`}
          stroke="#947c71"
          strokeWidth="3"
        />
      </g>
    );
  }
  if (architecture === "school" || architecture === "campus") {
    return (
      <g className="signature-detail">
        <path
          d={`M${x + width * 0.3} ${y + 4} v-50`}
          stroke="#d8d9c9"
          strokeWidth="3"
        />
        <path d={`M${x + width * 0.3} ${y - 48} l23 8 -23 9Z`} fill="#e47867" />
        <rect
          x={x - 7}
          y={building.y - 26}
          width="14"
          height="22"
          fill="#edc273"
          stroke="#463e32"
          strokeWidth="2"
        />
      </g>
    );
  }
  if (["house", "villa", "riad"].includes(architecture)) {
    return (
      <g className="signature-detail">
        <path
          d={`M${x - width * 0.56} ${y + 19} L${x} ${y - 17} L${x + width * 0.56} ${y + 19} L${x} ${y + 48} Z`}
          fill={architecture === "riad" ? "#a76452" : "#a47758"}
          stroke="#e3c7a7"
          strokeWidth="2"
        />
        <rect
          x={x - 7}
          y={y + height * 0.55}
          width="14"
          height={height * 0.36}
          rx="5"
          fill="#513e35"
          stroke="#d6bb91"
          strokeWidth="2"
        />
        {architecture === "villa" && (
          <path d={`M${x + width * 0.28} ${y + 15} v-25 h10 v25`} fill="#9f8063" />
        )}
      </g>
    );
  }
  if (["shop", "cafe", "pharmacy", "garage"].includes(architecture)) {
    const awning =
      architecture === "pharmacy"
        ? "#54a985"
        : architecture === "cafe"
          ? "#c47a50"
          : "#d4ad60";
    return (
      <g className="signature-detail">
        <path
          d={`M${x - width * 0.4} ${y + height * 0.42} h${width * 0.8} l-7 16 h-${width * 0.8}Z`}
          fill={awning}
          stroke="#f0ddba"
          strokeWidth="2"
        />
        <rect
          x={x - width * 0.28}
          y={y + height * 0.58}
          width={width * 0.56}
          height={height * 0.28}
          fill="#8cc9cf"
          fillOpacity=".7"
          stroke="#e7dbc3"
          strokeWidth="2"
        />
        <path
          d={`M${x - width * 0.4} ${y + height * 0.4} h${width * 0.8}`}
          stroke="#f4ead5"
          strokeWidth="4"
        />
      </g>
    );
  }
  if (architecture === "residential") {
    return (
      <g className="signature-detail" stroke="#e6d6bb" strokeWidth="3">
        {[0.35, 0.62, 0.88].map((floor) => (
          <path
            key={floor}
            d={`M${x - width * 0.38} ${y + height * floor} h${width * 0.28} m-2 -9 v13 m${width * 0.3} -4 h${width * 0.25} m-2 -9 v13`}
          />
        ))}
      </g>
    );
  }
  if (architecture === "dome") {
    return (
      <g className="signature-detail">
        <ellipse
          cx={x}
          cy={y + 4}
          rx={width * 0.35}
          ry="23"
          fill="#82a786"
          stroke="#c5d7bd"
          strokeWidth="3"
        />
        <path
          d={`M${x} ${y - 19} v-18 M${x - 4} ${y - 34} h8`}
          stroke="#f1cf7c"
          strokeWidth="4"
        />
        <path
          d={`M${x - width * 0.42} ${y + 18} v${height * 0.6} M${x + width * 0.42} ${y + 18} v${height * 0.6}`}
          stroke="#dfd4b8"
          strokeWidth="4"
        />
      </g>
    );
  }
  if (architecture === "station") {
    return (
      <g className="signature-detail">
        <path
          d={`M${x - width * 0.56} ${y + 24} h${width * 1.12} l-10 12 h-${width * 0.98}Z`}
          fill="#d6d0bd"
          stroke="#5e6e77"
          strokeWidth="2"
        />
        <path
          d={`M${x - width * 0.4} ${building.y - 8} h${width * 0.8}`}
          stroke="#dbe2e2"
          strokeWidth="3"
        />
        <path
          d={`M${x - width * 0.4} ${building.y - 2} h${width * 0.8}`}
          stroke="#dbe2e2"
          strokeWidth="3"
        />
      </g>
    );
  }
  if (architecture === "industrial" || architecture === "warehouse") {
    return (
      <g className="signature-detail">
        <path
          d={`M${x + width * 0.2} ${y + 12} v-43 h12 v43 M${x + width * 0.35} ${y + 12} v-31 h10 v31`}
          fill="#80675b"
          stroke="#c5b29a"
          strokeWidth="2"
        />
        <path
          d={`M${x - width * 0.33} ${y + height * 0.5} v${height * 0.43} h${width * 0.28} v-${height * 0.43}Z`}
          fill="#2b3d43"
          stroke="#c2bda9"
          strokeWidth="3"
        />
        <path
          d={`M${x - width * 0.33} ${y + height * 0.65} h${width * 0.28}`}
          stroke="#c2bda9"
          strokeWidth="2"
        />
      </g>
    );
  }
  if (architecture === "greenhouse") {
    return (
      <g
        className="signature-detail"
        fill="#95d2c2"
        fillOpacity=".3"
        stroke="#bde0c8"
        strokeWidth="3"
      >
        <path
          d={`M${x - width * 0.45} ${y + 20} l${width * 0.45} -30 ${width * 0.45} 30 v${height * 0.5} h-${width * 0.9}Z`}
        />
        <path
          d={`M${x} ${y - 10} v${height * 0.66} M${x - width * 0.3} ${y + 12} v${height * 0.58} M${x + width * 0.3} ${y + 12} v${height * 0.58}`}
        />
      </g>
    );
  }
  if (architecture === "sports") {
    return (
      <g className="signature-detail">
        <ellipse
          cx={x}
          cy={y + 24}
          rx={width * 0.44}
          ry="22"
          fill="#42765c"
          stroke="#e7e3ca"
          strokeWidth="4"
        />
        <ellipse
          cx={x}
          cy={y + 24}
          rx={width * 0.25}
          ry="11"
          fill="none"
          stroke="#e7e3ca"
          strokeWidth="2"
        />
      </g>
    );
  }
  if (["tower", "hotel"].includes(architecture)) {
    return (
      <g className="signature-detail">
        <path
          d={`M${x - width * 0.22} ${y + 18} v-40 h${width * 0.44} v40 M${x} ${y - 22} v-30`}
          fill="#526878"
          stroke="#c7d8da"
          strokeWidth="3"
        />
        <circle cx={x} cy={y - 53} r="4" fill="#f5bd64" />
      </g>
    );
  }
  if (architecture === "market" || architecture === "mall") {
    return (
      <g className="signature-detail">
        {[-0.32, -0.05, 0.22].map((offset, index) => (
          <path
            key={index}
            d={`M${x + width * offset} ${y + height * 0.5} l${width * 0.25} 14`}
            stroke={index % 2 ? "#efc575" : "#f3e6cf"}
            strokeWidth="8"
          />
        ))}
        <path
          d={`M${x - width * 0.42} ${y + height * 0.52} h${width * 0.85}`}
          stroke="#e8d6ba"
          strokeWidth="3"
        />
      </g>
    );
  }
  if (architecture === "civic") {
    return (
      <g className="signature-detail" stroke="#e0d7c2" strokeWidth="4">
        {[-0.3, -0.1, 0.1, 0.3].map((offset) => (
          <path
            key={offset}
            d={`M${x + width * offset} ${y + height * 0.45} v${height * 0.42}`}
          />
        ))}
        <path d={`M${x - width * 0.4} ${y + height * 0.88} h${width * 0.8}`} />
      </g>
    );
  }
  return null;
}

function BuildingWindows({ building }) {
  const floors = Math.max(1, Math.floor((building.height - 30) / 27));
  const roofY = building.y - building.height;

  return Array.from({ length: floors }, (_, floor) => {
    const rowY = roofY + 30 + floor * 27;
    const windowY = roofY + 45 + floor * 27;

    return (
      <g key={floor}>
        <path
          d={`M${building.x - building.width / 2 + 12} ${rowY} l11 6 v12 l-11 -6z`}
          fill="#c9e4e4"
          opacity=".68"
        />
        <path
          d={`M${building.x + 14} ${rowY} l12 -7 v12 l-12 7z`}
          fill="#a9d4e4"
          opacity=".54"
        />
        <path
          d={`M${building.x - building.width / 2 + 40} ${windowY} l10 5 v12 l-10 -5z`}
          fill="#f4c77c"
          opacity={floor === 0 ? ".72" : ".43"}
        />
      </g>
    );
  });
}

export default function CityBuilding({ building, isSelected, onSelect }) {
  const faces = buildingFaces[building.hue];
  const x = building.x;
  const y = building.y - building.height;
  const width = building.width;
  const height = building.height;
  const baseY = building.y;

  return (
    <g
      className={`building ${isSelected ? "selected" : ""}`}
      onClick={onSelect}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          onSelect();
        }
      }}
      role="button"
      tabIndex={0}
      aria-label={`${building.name}, actif ${building.tag}`}
    >
      <ellipse
        cx={x}
        cy={baseY + 4}
        rx={width * 0.82}
        ry="19"
        fill="#080e12"
        opacity=".3"
      />

      <path
        d={`M${x - width / 2} ${y + 26} L${x} ${y + 52} V${baseY} L${x - width / 2} ${baseY - 26} Z`}
        fill={faces.front}
        stroke="#9eb3bd"
        strokeOpacity=".3"
      />
      <path
        d={`M${x - width / 2} ${y + 26} L${x} ${y} L${x + width / 2} ${y + 26} L${x} ${y + 52} Z`}
        fill={faces.roof}
        stroke="#d0dce0"
        strokeOpacity=".27"
      />
      <path
        d={`M${x} ${y + 52} L${x + width / 2} ${y + 26} V${baseY - 26} L${x} ${baseY} Z`}
        fill={faces.side}
      />

      {building.style === "dome" && building.architecture !== "dome" && (
        <g>
          <ellipse
            cx={x}
            cy={y + 9}
            rx={width * 0.27}
            ry="17"
            fill={faces.roof}
            stroke="#d0dce0"
            strokeOpacity=".5"
          />
          <path d={`M${x} ${y - 14} v-14`} stroke="#d0dce0" strokeWidth="3" />
        </g>
      )}
      {building.style === "tower" &&
        !["tower", "hotel"].includes(building.architecture) && (
          <g>
            <path
              d={`M${x - 12} ${y + 18} v-36 h24 v36`}
              fill={faces.side}
              stroke="#b9c8cc"
              strokeOpacity=".5"
            />
            <path d={`M${x} ${y - 18} v-18`} stroke="#d0dce0" strokeWidth="3" />
            <circle cx={x} cy={y - 38} r="3" fill="#f5bd64" />
          </g>
        )}
      {building.style === "gable" &&
        !["house", "villa"].includes(building.architecture) && (
          <path
            d={`M${x - width / 2 - 5} ${y + 28} L${x} ${y - 8} L${x + width / 2 + 5} ${y + 28} L${x} ${y + 56} Z`}
            fill={faces.roof}
            stroke="#d0dce0"
            strokeOpacity=".45"
          />
        )}
      {building.style === "stepped" && (
        <g>
          <path
            d={`M${x - width * 0.32} ${y + 24} v-24 h${width * 0.64} v24`}
            fill={faces.side}
          />
          <path
            d={`M${x - width * 0.2} ${y} v-20 h${width * 0.4} v20`}
            fill={faces.roof}
            stroke="#d0dce0"
            strokeOpacity=".4"
          />
        </g>
      )}
      {building.style === "courtyard" && (
        <path
          d={`M${x - 16} ${y + 26} l16 -9 16 9 -16 9Z`}
          fill="#17251f"
          stroke="#d0dce0"
          strokeOpacity=".4"
        />
      )}
      {building.style === "modern" && (
        <g>
          <path
            d={`M${x - width * 0.27} ${y + 23} l${width * 0.23} -12 18 10 -${width * 0.23} 12Z`}
            fill="#81c9db"
            stroke="#d0dce0"
            strokeOpacity=".5"
          />
          <path
            d={`M${x + 5} ${y + 21} l16 -9 17 10 -16 9Z`}
            fill="#81c9db"
            stroke="#d0dce0"
            strokeOpacity=".5"
          />
        </g>
      )}

      <ArchitectureDetails building={building} />

      <BuildingWindows building={building} />

      <g className="building-badge">
        <ellipse
          cx={x}
          cy={y - 16}
          rx="13"
          ry="12"
          fill="#142027"
          stroke="#8a9ba1"
          strokeWidth="1.5"
        />
        <text x={x} y={y - 12} textAnchor="middle" fontSize="13" aria-hidden="true">
          {building.emoji}
        </text>
      </g>

      <text x={x} y={baseY + 48} textAnchor="middle" className="building-label">
        {building.name}
      </text>
      {isSelected && (
        <text x={x} y={baseY + 62} textAnchor="middle" className="building-sub">
          RÉF. ACTIF · {building.tag}
        </text>
      )}
    </g>
  );
}
