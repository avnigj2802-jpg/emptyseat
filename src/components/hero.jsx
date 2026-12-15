
import { useState } from "react";

const groundTables = [
  { id: 1, x: 270, y: 245 },
  { id: 2, x: 355, y: 205 },
  { id: 3, x: 445, y: 205 },
  { id: 4, x: 530, y: 245 },
  { id: 5, x: 320, y: 335 },
  { id: 6, x: 480, y: 335 },
];

const firstTables = [
  { id: 1, x: 310, y: 115 },
  { id: 2, x: 570, y: 155 },
  { id: 3, x: 170, y: 255 },
  { id: 4, x: 170, y: 400 },
  { id: 5, x: 650, y: 330 },
  { id: 6, x: 470, y: 440 },
];

const groundRooms = [
  { id: 1, x: 270, y: 55, w: 105, h: 65 },
  { id: 2, x: 390, y: 55, w: 105, h: 65 },
  { id: 3, x: 80, y: 180, w: 105, h: 85 },
  { id: 4, x: 615, y: 180, w: 105, h: 85 },
  { id: 5, x: 80, y: 310, w: 105, h: 85 },
  { id: 6, x: 615, y: 310, w: 105, h: 85 },
];

function Hero() {
  const [floor, setFloor] = useState("ground");
  const [selected, setSelected] = useState(null);

  const isGround = floor === "ground";
  const tables = isGround ? groundTables : firstTables;

  function changeFloor(value) {
    setFloor(value);
    setSelected(null);
  }

  function selectTable(id) {
    setSelected({
      type: "Table",
      id,
      seats: isGround ? 8 : 6,
    });
  }

  function selectRoom(id) {
    setSelected({
      type: "Reading Room",
      id,
      seats: 4,
    });
  }

  return (
    <section className="min-h-screen bg-slate-50 px-4 py-10">
      <div className="max-w-6xl mx-auto">

        <div className="mb-8">
          <p className="text-blue-600 font-semibold text-sm">
            EMPTYSEAT · LIBRARY EXPLORER
          </p>
          <h1 className="text-3xl md:text-4xl font-bold text-slate-900 mt-2">
            Explore your library
          </h1>
          <p className="text-slate-500 mt-2">
            Choose a floor and click a table or reading room.
          </p>
        </div>

        <div className="bg-white rounded-3xl shadow-sm border p-5 md:p-7">

          {/* FLOOR SELECTOR */}
          <div className="flex flex-wrap gap-3 mb-6">
            <button
              onClick={() => changeFloor("ground")}
              className={`px-6 py-3 rounded-xl font-semibold ${
                isGround
                  ? "bg-blue-600 text-white"
                  : "bg-slate-100 text-slate-600"
              }`}
            >
              Ground Floor
            </button>

            <button
              onClick={() => changeFloor("first")}
              className={`px-6 py-3 rounded-xl font-semibold ${
                !isGround
                  ? "bg-blue-600 text-white"
                  : "bg-slate-100 text-slate-600"
              }`}
            >
              First Floor
            </button>
          </div>

          {/* ARCHITECTURAL FLOOR PLAN */}
          <div className="rounded-2xl bg-slate-100 p-2 md:p-5 overflow-hidden">
            <svg
              viewBox="0 0 800 520"
              className="w-full h-auto"
              role="img"
              aria-label={`${floor} library floor plan`}
            >

              {/* GROUND FLOOR */}
              {isGround && (
                <>
                  {/* BUILDING OUTLINE */}
                  <rect
                    x="45" y="25" width="710" height="460"
                    rx="8" fill="#ffffff"
                    stroke="#475569" strokeWidth="7"
                  />

                  {/* READING ROOMS */}
                  {groundRooms.map((room) => (
                    <g
                      key={room.id}
                      onClick={() => selectRoom(room.id)}
                      className="cursor-pointer"
                    >
                      <rect
                        x={room.x} y={room.y}
                        width={room.w} height={room.h}
                        rx="8"
                        fill={
                          selected?.type === "Reading Room" &&
                          selected.id === room.id
                            ? "#bfdbfe" : "#ede9fe"
                        }
                        stroke="#8b5cf6"
                        strokeWidth="3"
                      />
                      <text
                        x={room.x + room.w / 2}
                        y={room.y + room.h / 2 - 5}
                        textAnchor="middle"
                        fontSize="13"
                        fill="#5b21b6"
                        fontWeight="bold"
                      >
                        Room {room.id}
                      </text>
                      <text
                        x={room.x + room.w / 2}
                        y={room.y + room.h / 2 + 15}
                        textAnchor="middle"
                        fontSize="11"
                        fill="#6b21a8"
                      >
                        4 seats
                      </text>
                    </g>
                  ))}

                  {/* CENTRAL SEMICIRCULAR TABLE AREA */}
                  <text
                    x="400" y="155"
                    textAnchor="middle"
                    fontSize="17"
                    fontWeight="bold"
                    fill="#475569"
                  >
                    CENTRAL STUDY AREA
                  </text>

                  <path
                    d="M 215 365 Q 400 90 585 365"
                    fill="none"
                    stroke="#cbd5e1"
                    strokeWidth="3"
                    strokeDasharray="8 8"
                  />

                  {/* SIX TABLES */}
                  {tables.map((table) => (
                    <g
                      key={table.id}
                      onClick={() => selectTable(table.id)}
                      className="cursor-pointer"
                    >
                      <circle
                        cx={table.x}
                        cy={table.y}
                        r="34"
                        fill={
                          selected?.type === "Table" &&
                          selected.id === table.id
                            ? "#93c5fd" : "#dbeafe"
                        }
                        stroke="#2563eb"
                        strokeWidth="3"
                      />
                      <text
                        x={table.x}
                        y={table.y - 3}
                        textAnchor="middle"
                        fontSize="13"
                        fill="#1e40af"
                        fontWeight="bold"
                      >
                        T{table.id}
                      </text>
                      <text
                        x={table.x}
                        y={table.y + 14}
                        textAnchor="middle"
                        fontSize="10"
                        fill="#1e40af"
                      >
                        8 seats
                      </text>
                    </g>
                  ))}
                </>
              )}

              {/* FIRST FLOOR */}
              {!isGround && (
                <>
                  {/* BUILDING OUTLINE */}
                  <rect
                    x="45" y="25" width="710" height="460"
                    rx="8" fill="#ffffff"
                    stroke="#475569" strokeWidth="7"
                  />

                  {/* BOOKSHELVES */}
                  <rect
                    x="75" y="40" width="650" height="35"
                    rx="5" fill="#d6d3d1"
                    stroke="#78716c" strokeWidth="2"
                  />
                  <text
                    x="400" y="63"
                    textAnchor="middle"
                    fontSize="15"
                    fill="#44403c"
                    fontWeight="bold"
                  >
                    BOOKSHELVES
                  </text>

                  <rect
                    x="75" y="75" width="35" height="390"
                    rx="5" fill="#d6d3d1"
                    stroke="#78716c" strokeWidth="2"
                  />
                  <text
                    x="98" y="290"
                    transform="rotate(-90 98 290)"
                    textAnchor="middle"
                    fontSize="13"
                    fill="#44403c"
                  >
                    BOOKSHELVES
                  </text>

                  {/* CHARGING SPOTS */}
                  {Array.from({ length: 8 }, (_, i) => (
                    <g key={i}>
                      <circle
                        cx={145 + i * 65}
                        cy="95"
                        r="9"
                        fill="#fbbf24"
                        stroke="#b45309"
                        strokeWidth="2"
                      />
                    </g>
                  ))}

                  {/* CENTRAL RAILING */}
                  <path
                    d="M 250 250
                       C 245 155, 345 145, 405 175
                       C 485 205, 560 245, 565 325
                       C 575 390, 530 435, 510 450"
                    fill="none"
                    stroke="#94a3b8"
                    strokeWidth="12"
                    strokeLinecap="round"
                  />

                  <text
                    x="405" y="310"
                    textAnchor="middle"
                    fontSize="17"
                    fontWeight="bold"
                    fill="#64748b"
                  >
                    RAILING
                  </text>

                  {/* SIX TABLES */}
                  {tables.map((table) => (
                    <g
                      key={table.id}
                      onClick={() => selectTable(table.id)}
                      className="cursor-pointer"
                    >
                      <ellipse
                        cx={table.x}
                        cy={table.y}
                        rx="43"
                        ry="30"
                        fill={
                          selected?.type === "Table" &&
                          selected.id === table.id
                            ? "#93c5fd" : "#dbeafe"
                        }
                        stroke="#2563eb"
                        strokeWidth="3"
                      />
                      <text
                        x={table.x}
                        y={table.y - 3}
                        textAnchor="middle"
                        fontSize="13"
                        fill="#1e40af"
                        fontWeight="bold"
                      >
                        T{table.id}
                      </text>
                      <text
                        x={table.x}
                        y={table.y + 13}
                        textAnchor="middle"
                        fontSize="10"
                        fill="#1e40af"
                      >
                        6 seats
                      </text>
                    </g>
                  ))}
                </>
              )}
            </svg>
          </div>

          {/* MAP LEGEND */}
          <div className="flex flex-wrap gap-5 mt-5 text-sm text-slate-600">
            <span>🔵 Study tables</span>
            {isGround && <span>🟣 Reading rooms</span>}
            {!isGround && <span>🟡 Charging spots</span>}
            {!isGround && <span>⚪ Railing</span>}
          </div>

          {/* SELECTED ITEM */}
          <div className="mt-6 rounded-2xl bg-blue-50 border border-blue-100 p-5">
            {selected ? (
              <>
                <p className="text-sm text-blue-600 font-semibold">
                  SELECTED SPACE
                </p>
                <h2 className="text-2xl font-bold text-slate-900 mt-1">
                  {selected.type} {selected.id}
                </h2>
                <p className="text-slate-600 mt-1">
                  Capacity: {selected.seats} seats
                </p>
                <button
                  onClick={() =>
                    alert("Next, we will open individual seat selection!")
                  }
                  className="mt-4 bg-blue-600 text-white px-6 py-3 rounded-xl font-semibold"
                >
                  View Seats →
                </button>
              </>
            ) : (
              <p className="text-slate-600">
                Select a table or reading room on the map to see its details.
              </p>
            )}
          </div>

        </div>
      </div>
    </section>
  );
}

export default Hero;
