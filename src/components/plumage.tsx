/**
 * The folded wing of a rock dove, close up: rows of overlapping feathers that
 * lengthen towards the wing tip, crossed by the two dark bars of the species.
 *
 * Feather shapes and tones are computed once from fixed numbers, so the server
 * and the browser draw the same picture.
 */
interface Row {
  y: number
  width: number
  length: number
  bar: boolean
}

const ROWS: Array<Row> = []
for (let index = 0, y = -260; y < 1250; index++) {
  const width = 62 + index * 9.5
  const length = width * 2.1
  ROWS.push({ y, width, length, bar: index === 5 || index === 8 })
  y += width * 0.82
}

function feather(width: number, length: number): string {
  const half = width / 2
  const shoulder = length - width * 0.62
  return `M${-half} 0V${shoulder}C${-half} ${length - width * 0.12} ${-half * 0.5} ${length} 0 ${length}S${half} ${length - width * 0.12} ${half} ${shoulder}V0Z`
}

/** 0 to 1, fixed for each feather */
function scatter(row: number, column: number): number {
  const value = Math.sin(row * 127.1 + column * 311.7) * 43758.5453
  return value - Math.floor(value)
}

export function Plumage({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 900 1000"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      className={className}
    >
      <g transform="rotate(-24 450 500)">
        {/* The rows nearest the shoulder lie on top, so they come last */}
        {ROWS.map((row, index) => ({ row, index }))
          .reverse()
          .map(({ row, index }) => {
            const columns = Math.ceil(1500 / row.width)
            return (
              <g key={index}>
                {Array.from({ length: columns }, (_, column) => {
                  const shift = index % 2 === 0 ? 0 : row.width / 2
                  const x = -300 + column * row.width + shift
                  const tone = Math.round(scatter(index, column) * 100)
                  const from = row.bar ? '--bar-a' : '--vane-a'
                  const to = row.bar ? '--bar-b' : '--vane-b'
                  return (
                    <g key={column} transform={`translate(${x} ${row.y})`}>
                      <path
                        d={feather(row.width * 1.06, row.length)}
                        style={{
                          fill: `color-mix(in oklch, var(${from}) ${tone}%, var(${to}))`,
                          stroke: 'var(--edge)',
                          strokeWidth: 1.5,
                        }}
                      />
                      <path
                        d={`M0 0V${row.length - row.width * 0.2}`}
                        style={{ stroke: 'var(--edge)', strokeWidth: 1.5 }}
                      />
                    </g>
                  )
                })}
              </g>
            )
          })}
      </g>
    </svg>
  )
}
