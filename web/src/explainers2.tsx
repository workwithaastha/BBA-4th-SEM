import type { Explainer } from './explainers'
import { Arrow, Box, COL, Dot, Draw, Mover, Pop, Pulse, Txt, poly } from './exkit'
import { MORE3 } from './explainers3'

type DP = { marker: string }
const inr = (n: number) => n.toLocaleString('en-IN')

// ---------- ABC analysis ----------
const ABC_COL = { A: COL.c, B: COL.a, C: COL.b }
const seg = (step: number, x: number, w: number, y: number, key: 'A' | 'B' | 'C', label: string, d = 0) => (
  <Pop step={step} d={d}>
    <rect x={x} y={y} width={w - 2} height={46} rx={8} fill={COL.box} stroke={ABC_COL[key]} strokeWidth={2.5} />
    <text x={x + (w - 2) / 2} y={y + 28} textAnchor="middle" fontSize={13} fontWeight={800} fill={COL.ink}>
      {label}
    </text>
  </Pop>
)
const AbcAnalysis = () => (
  <>
    <Txt step={0} x={80} y={50} size={14} fill={COL.dim} anchor="start">Items in stock: 100%</Txt>
    {seg(0, 80, 50, 60, 'A', 'A 10%', 0.3)}
    {seg(0, 130, 100, 60, 'B', 'B 20%', 0.6)}
    {seg(0, 230, 350, 60, 'C', 'C 70%: many cheap items', 0.9)}
    <Txt step={1} x={80} y={160} size={14} fill={COL.dim} anchor="start">Money (value of usage): 100%</Txt>
    {seg(1, 80, 350, 170, 'A', 'A 70% of the money', 0.3)}
    {seg(1, 430, 100, 170, 'B', 'B 20%', 0.7)}
    {seg(1, 530, 50, 170, 'C', 'C 10%', 1.1)}
    <Draw step={2} path="M80 106L80 170" color={COL.c} dash="5 5" />
    <Draw step={2} d={0.3} path="M128 106L428 170" color={COL.c} dash="5 5" />
    <Txt step={2} until={2} d={0.8} x={330} y={256} size={16} fill={COL.c}>10% of the items carry 70% of the money</Txt>
    <Txt step={3} x={105} y={262} size={14} fill={COL.c}>A: tight</Txt>
    <Txt step={3} x={105} y={282} size={14} fill={COL.c}>control</Txt>
    <Txt step={3} d={0.4} x={330} y={262} size={14} fill={COL.a}>B: moderate control</Txt>
    <Txt step={3} d={0.8} x={500} y={262} size={14} fill={COL.b}>C: simple, loose control</Txt>
  </>
)

// ---------- Control chart ----------
const CP: number[] = [172, 160, 182, 166, 152, 176, 186, 160, 170, 156, 176]
const cx = (i: number) => 90 + i * 44
const ControlChart = () => {
  const pts = CP.map((y, i) => [cx(i), y] as [number, number])
  return (
    <>
      <Draw step={0} path="M60 280L60 40" color={COL.dim} width={2} />
      <Draw step={0} d={0.3} path="M60 170L610 170" color={COL.b} width={2.5} />
      <Txt step={0} d={0.9} x={612} y={192} size={13} fill={COL.b} anchor="end">Centre line (average)</Txt>
      <Txt step={0} d={0.9} x={20} y={40} size={13} fill={COL.dim} anchor="start">Measure</Txt>
      <Txt step={0} d={1.2} x={330} y={304} size={13} fill={COL.dim}>Samples taken over time →</Txt>
      <Draw step={1} path="M60 90L610 90" color={COL.c} dash="8 6" />
      <Draw step={1} d={0.3} path="M60 250L610 250" color={COL.c} dash="8 6" />
      <Txt step={1} d={0.7} x={68} y={84} size={13} fill={COL.c} anchor="start">UCL = average + 3 sigma</Txt>
      <Txt step={1} d={0.7} x={68} y={270} size={13} fill={COL.c} anchor="start">LCL = average − 3 sigma</Txt>
      <Draw step={2} path={poly(pts)} color={COL.a} width={3} />
      {pts.map(([x, y], i) => (
        <Dot key={i} step={2} d={0.15 * i} x={x} y={y} r={5} color={COL.a} />
      ))}
      <Txt step={2} until={2} d={2} x={330} y={36} size={15} fill={COL.a}>All points inside the limits: the process is in control</Txt>
      <Draw step={3} path={`M${cx(10)} ${CP[10]}L${cx(11)} 62`} color={COL.c} width={3} />
      <Pulse step={3}>
        <Dot step={3} d={0.5} x={cx(11)} y={62} r={9} color={COL.c} />
      </Pulse>
      <Txt step={3} d={0.9} x={cx(11) - 14} y={52} size={15} fill={COL.c} anchor="end">Outside UCL: out of control, find the cause</Txt>
    </>
  )
}

// ---------- Product life cycle ----------
const PL = [
  { name: 'Introduction', path: 'M60 255C100 252 140 245 170 228', col: COL.b, say: 'Introduction: low sales, high cost, usually a loss' },
  { name: 'Growth', path: 'M170 228C220 160 260 80 310 72', col: COL.d, say: 'Growth: sales and profit rise fast, competitors arrive' },
  { name: 'Maturity', path: 'M310 72C360 62 410 70 450 100', col: COL.a, say: 'Maturity: sales peak, competition is high, cut costs' },
  { name: 'Decline', path: 'M450 100C500 150 540 230 600 255', col: COL.c, say: 'Decline: sales fall; drop or revive the product' },
]
const LifeCycle = () => (
  <>
    <Draw step={0} path="M50 270L610 270" color={COL.dim} width={2} />
    <Draw step={0} d={0.3} path="M50 270L50 40" color={COL.dim} width={2} />
    <Txt step={0} d={0.8} x={330} y={304} size={13} fill={COL.dim}>Time →</Txt>
    <Txt step={0} d={0.8} x={20} y={36} size={13} fill={COL.dim} anchor="start">Sales</Txt>
    <Draw step={1} path="M170 270L170 50M310 270L310 50M450 270L450 50" color={COL.dim} dash="4 6" width={1.5} />
    {PL.map((s, i) => (
      <g key={s.name}>
        <Draw step={i + 1} d={0.3} path={s.path} color={s.col} width={5} glow />
        <Txt step={i + 1} d={0.2} x={[115, 240, 380, 525][i]} y={292} size={13} fill={s.col}>{s.name}</Txt>
        <Txt step={i + 1} until={i + 1} d={0.8} x={330} y={26} size={15} fill={s.col}>{s.say}</Txt>
      </g>
    ))}
  </>
)

// ---------- Personal selling process ----------
const SP: [string, string][] = [
  ['1 Prospecting', 'Find likely buyers'],
  ['2 Pre-approach', 'Plan the call'],
  ['3 Approach', 'First contact'],
  ['4 Presentation', 'Show and demo'],
  ['5 Objections', 'Answer doubts'],
  ['6 Closing', 'Ask for the order'],
  ['7 Follow-up', 'Keep the customer'],
]
const spPos = (i: number): [number, number] => (i < 4 ? [20 + i * 160, 50] : [100 + (i - 4) * 160, 190])
const SalesProcess = ({ marker }: DP) => (
  <>
    {SP.map(([t, s], i) => {
      const [x, y] = spPos(i)
      const step = Math.max(0, i - 1)
      return <Box key={t} step={step} d={i === 0 ? 0.2 : 0.4} x={x} y={y} w={120} h={64} text={t} sub={s} color={i === 6 ? COL.d : COL.a} size={13} />
    })}
    {[0, 1, 2].map((i) => (
      <Arrow key={i} step={Math.max(0, i)} d={0.9} x1={spPos(i)[0] + 124} y1={82} x2={spPos(i + 1)[0] - 4} y2={82} marker={marker} />
    ))}
    <Draw step={3} d={0.6} path="M580 118L580 154L160 154L160 186" marker={marker} />
    {[4, 5].map((i) => (
      <Arrow key={i} step={i - 1} d={0.9} x1={spPos(i)[0] + 124} y1={222} x2={spPos(i + 1)[0] - 4} y2={222} marker={marker} />
    ))}
    <Txt step={5} d={0.8} x={330} y={296} size={15} fill={COL.d}>Follow-up brings repeat orders and new leads</Txt>
  </>
)

// ---------- WACC ----------
const Wacc = () => (
  <>
    <Txt step={0} x={80} y={46} size={13} fill={COL.dim} anchor="start">Share of total funds</Txt>
    <Pop step={0} d={0.3}>
      <rect x={70} y={56} width={248} height={50} rx={8} fill={COL.box} stroke={COL.a} strokeWidth={2.5} />
      <text x={194} y={87} textAnchor="middle" fontSize={15} fontWeight={800} fill={COL.ink}>Equity 50%</text>
    </Pop>
    <Pop step={0} d={0.7}>
      <rect x={322} y={56} width={48} height={50} rx={8} fill={COL.box} stroke={COL.e} strokeWidth={2.5} />
      <text x={346} y={87} textAnchor="middle" fontSize={12} fontWeight={800} fill={COL.ink}>Pref 10%</text>
    </Pop>
    <Pop step={0} d={1.1}>
      <rect x={374} y={56} width={196} height={50} rx={8} fill={COL.box} stroke={COL.b} strokeWidth={2.5} />
      <text x={472} y={87} textAnchor="middle" fontSize={15} fontWeight={800} fill={COL.ink}>Debt 40%</text>
    </Pop>
    <Txt step={1} x={194} y={146} size={16} fill={COL.a}>costs 14%</Txt>
    <Txt step={1} d={0.4} x={346} y={146} size={16} fill={COL.e}>12%</Txt>
    <Txt step={1} d={0.8} x={472} y={146} size={16} fill={COL.b}>7% after tax</Txt>
    <Txt step={2} x={194} y={196} size={15}>0.5 × 14 = 7.0</Txt>
    <Txt step={2} d={0.5} x={346} y={196} size={14}>0.1 × 12 = 1.2</Txt>
    <Txt step={2} d={1} x={500} y={196} size={15}>0.4 × 7 = 2.8</Txt>
    <Txt step={3} x={320} y={256} size={17}>7.0 + 1.2 + 2.8</Txt>
    <Txt step={3} d={0.8} x={320} y={290} size={22} fill={COL.d}>WACC = 11%</Txt>
  </>
)

// ---------- Leverage ----------
const LV: [string, number, string][] = [
  ['Sales', 1000000, COL.b],
  ['Variable cost', 600000, COL.c],
  ['Contribution', 400000, COL.d],
  ['Fixed cost', 200000, COL.c],
  ['EBIT', 200000, COL.d],
  ['Interest', 50000, COL.c],
  ['EBT', 150000, COL.d],
]
const lvStep = [0, 0, 0, 1, 1, 2, 2]
const Leverage = () => (
  <>
    {LV.map(([name, v, col], i) => {
      const y = 16 + i * 36
      const w = v * 0.0004
      return (
        <g key={name}>
          <Txt step={lvStep[i]} d={(i % 3) * 0.5} x={20} y={y + 16} size={13} fill={COL.dim} anchor="start">{name}</Txt>
          <Pop step={lvStep[i]} d={(i % 3) * 0.5}>
            <rect x={130} y={y} width={w} height={22} rx={5} fill={col} opacity={0.9} />
            <text x={136 + w} y={y + 16} fontSize={13} fontWeight={800} fill={COL.ink}>{inr(v)}</text>
          </Pop>
        </g>
      )
    })}
    <Txt step={1} d={1} x={330} y={16 + 3 * 36 + 16} size={14} fill={COL.a} anchor="start">DOL = 4,00,000 ÷ 2,00,000 = 2</Txt>
    <Txt step={2} d={1} x={330} y={16 + 5 * 36 + 16} size={14} fill={COL.a} anchor="start">DFL = 2,00,000 ÷ 1,50,000 = 1.33</Txt>
    <Txt step={3} x={320} y={284} size={17} fill={COL.d}>DCL = 2 × 1.33 = 2.67</Txt>
    <Txt step={3} d={0.8} x={320} y={308} size={14}>A 10% rise in sales gives about a 26.7% rise in EPS</Txt>
  </>
)

// ---------- Capital structure theories ----------
const CapStructure = () => (
  <>
    <Draw step={0} path="M60 280L60 50" color={COL.dim} width={2} />
    <Draw step={0} d={0.3} path="M60 280L610 280" color={COL.dim} width={2} />
    <Txt step={0} d={0.8} x={335} y={304} size={13} fill={COL.dim}>Share of debt in the capital →</Txt>
    <Txt step={0} d={0.8} x={20} y={50} size={13} fill={COL.dim} anchor="start">Cost</Txt>
    <Txt step={0} until={0} d={1.2} x={335} y={26} size={15} fill={COL.dim}>Does the debt-equity mix change the overall cost of capital?</Txt>
    <Draw step={1} path="M70 90L590 225" color={COL.b} width={4} glow />
    <Txt step={1} until={1} d={0.8} x={335} y={26} size={15} fill={COL.b}>NI approach: more debt always lowers the cost</Txt>
    <Draw step={2} path="M70 140L590 140" color={COL.a} width={4} glow />
    <Txt step={2} until={2} d={0.8} x={335} y={26} size={15} fill={COL.a}>NOI approach: the cost stays the same; mix does not matter</Txt>
    <Draw step={3} path="M70 90C150 150 220 190 300 192C390 194 500 130 590 70" color={COL.e} width={4} glow />
    <Dot step={3} d={1} x={300} y={192} r={8} color={COL.d} />
    <Draw step={3} d={1.2} path="M300 200L300 280" color={COL.d} dash="6 6" />
    <Txt step={3} d={1.4} x={300} y={250} size={14} fill={COL.d}>Optimum mix</Txt>
    <Txt step={3} until={3} d={0.8} x={335} y={26} size={15} fill={COL.e}>Traditional: falls, reaches a minimum, then rises</Txt>
    <Txt step={4} x={335} y={26} size={15} fill={COL.ink}>MM with tax: debt adds value equal to the tax shield, tD</Txt>
  </>
)

// ---------- NPV ----------
const NX = [70, 200, 330, 460, 590]
const PVS = [363.64, 330.58, 300.53, 273.21]
const Npv = () => (
  <>
    <Draw step={0} path="M30 150L626 150" color={COL.dim} width={2} />
    {NX.map((x, i) => (
      <Txt key={i} step={0} d={0.1 * i} x={x} y={308} size={13} fill={COL.dim}>{`Year ${i}`}</Txt>
    ))}
    <Pop step={0} d={0.4}>
      <rect x={NX[0] - 22} y={150} width={44} height={120} rx={5} fill={COL.c} opacity={0.9} />
      <text x={NX[0]} y={288} textAnchor="middle" fontSize={14} fontWeight={800} fill={COL.c}>−1,000</text>
    </Pop>
    <Txt step={0} d={0.7} x={330} y={30} size={15} fill={COL.dim}>Invest Rs 1,000 today, receive Rs 400 a year for 4 years</Txt>
    {[1, 2, 3, 4].map((i) => (
      <Pop key={i} step={0} d={0.9 + i * 0.4}>
        <rect x={NX[i] - 22} y={102} width={44} height={48} rx={5} fill={COL.b} opacity={0.9} />
        <text x={NX[i]} y={94} textAnchor="middle" fontSize={14} fontWeight={800} fill={COL.b}>400</text>
      </Pop>
    ))}
    {[1, 2, 3, 4].map((i) => (
      <Pop key={i} step={1} d={0.3 + i * 0.5}>
        <rect x={NX[i] - 22} y={150} width={44} height={PVS[i - 1] * 0.12} rx={5} fill={COL.a} opacity={0.9} />
        <text x={NX[i]} y={150 + PVS[i - 1] * 0.12 + 16} textAnchor="middle" fontSize={14} fontWeight={800} fill={COL.a}>{Math.round(PVS[i - 1])}</text>
      </Pop>
    ))}
    <Txt step={1} until={1} d={0.5} x={330} y={60} size={14} fill={COL.a}>Discount each at 10%: later money is worth less today</Txt>
    <Txt step={2} d={0.2} x={330} y={60} size={15}>Total of present values ≈ 1,268</Txt>
    <Txt step={2} d={1} x={330} y={236} size={16} fill={COL.d}>NPV = 1,268 − 1,000 ≈ +268</Txt>
    <Txt step={2} d={1.8} x={330} y={266} size={15} fill={COL.d}>NPV above zero: accept the project</Txt>
  </>
)

// ---------- Dividend dates ----------
const DividendDates = ({ marker }: DP) => (
  <>
    <Draw step={0} path="M30 160L620 160" color={COL.dim} width={3} marker={marker} />
    <Dot step={0} d={0.4} x={90} y={160} r={9} color={COL.a} />
    <Box step={0} d={0.6} x={10} y={60} w={160} h={56} text="Declaration" sub="Board announces it" color={COL.a} size={14} />
    <Txt step={0} d={1.2} x={90} y={200} size={12} fill={COL.dim}>(final dividend: AGM approves)</Txt>
    <Dot step={1} d={0.2} x={330} y={160} r={9} color={COL.b} />
    <Box step={1} d={0.4} x={250} y={60} w={160} h={56} text="Record date" sub="Names in the books" color={COL.b} size={14} />
    <Box step={2} d={0.3} x={250} y={204} w={160} h={56} text="Ex-dividend date" sub="Same day under T+1" color={COL.c} size={14} />
    <Txt step={2} d={1} x={330} y={286} size={13} fill={COL.c}>Buy on or after it: no dividend, and the price drops</Txt>
    <Dot step={3} d={0.2} x={540} y={160} r={9} color={COL.d} />
    <Box step={3} d={0.4} x={460} y={60} w={160} h={56} text="Payment date" sub="Money reaches the bank" color={COL.d} size={14} />
    <Draw step={3} d={0.8} path="M90 140L90 134L540 134L540 140" color={COL.d} width={2} />
    <Txt step={3} d={1.2} x={315} y={128} size={13} fill={COL.d}>within 30 days of declaration</Txt>
  </>
)

// ---------- Black box ----------
const BlackBox = ({ marker }: DP) => (
  <>
    <Box step={0} d={0.2} x={14} y={64} w={176} h={60} text="Marketing mix" sub="product, price, place, promotion" color={COL.a} size={14} />
    <Box step={0} d={0.7} x={14} y={160} w={176} h={60} text="Environment" sub="economic, tech, political, cultural" color={COL.a} size={14} />
    <Txt step={0} d={1.2} x={102} y={44} size={14} fill={COL.a}>Stimuli (inputs)</Txt>
    <Arrow step={1} x1={194} y1={94} x2={246} y2={130} marker={marker} />
    <Arrow step={1} d={0.2} x1={194} y1={190} x2={246} y2={154} marker={marker} />
    <Pop step={1} d={0.5}>
      <rect x={250} y={60} width={140} height={170} rx={14} fill="#050507" stroke={COL.dim} strokeWidth={3} />
      <text x={320} y={130} textAnchor="middle" fontSize={54} fontWeight={900} fill={COL.dim}>?</text>
      <text x={320} y={166} textAnchor="middle" fontSize={15} fontWeight={800} fill={COL.ink}>Buyer's black box</text>
      <text x={320} y={186} textAnchor="middle" fontSize={11} fill={COL.dim}>attitudes, motives,</text>
      <text x={320} y={202} textAnchor="middle" fontSize={11} fill={COL.dim}>decision process</text>
    </Pop>
    <Arrow step={2} x1={394} y1={130} x2={448} y2={94} marker={marker} />
    <Arrow step={2} d={0.2} x1={394} y1={145} x2={448} y2={145} marker={marker} />
    <Arrow step={2} d={0.4} x1={394} y1={160} x2={448} y2={196} marker={marker} />
    <Box step={2} d={0.5} x={452} y={64} w={176} h={44} text="Product and brand" color={COL.d} size={14} />
    <Box step={2} d={0.8} x={452} y={124} w={176} h={44} text="Dealer" color={COL.d} size={14} />
    <Box step={2} d={1.1} x={452} y={184} w={176} h={44} text="Timing and amount" color={COL.d} size={14} />
    <Txt step={2} d={1.4} x={540} y={44} size={14} fill={COL.d}>Response (outputs)</Txt>
    <Txt step={3} x={320} y={270} size={15}>We see what goes in and what comes out,</Txt>
    <Txt step={3} d={0.5} x={320} y={292} size={15}>not what happens inside the mind.</Txt>
  </>
)

// ---------- Pavlov ----------
const R = { x: 430, w: 190 }
const Pavlov = ({ marker }: DP) => (
  <>
    <Txt step={0} until={0} x={320} y={34} size={15} fill={COL.a}>Food makes a dog salivate: a natural response</Txt>
    <Box step={0} until={0} d={0.3} x={30} y={120} w={150} h={64} text="Food" color={COL.a} />
    <Arrow step={0} until={0} d={0.8} x1={188} y1={152} x2={R.x - 8} y2={152} marker={marker} />
    <Box step={0} until={0} d={1.2} x={R.x} y={120} w={R.w} h={64} text="Salivation" color={COL.d} />

    <Txt step={1} until={1} x={320} y={34} size={15} fill={COL.b}>A bell alone means nothing to the dog</Txt>
    <Box step={1} until={1} d={0.3} x={30} y={120} w={150} h={64} text="Bell" color={COL.b} />
    <Arrow step={1} until={1} d={0.8} x1={188} y1={152} x2={R.x - 8} y2={152} marker={marker} color={COL.dim} dash="6 6" />
    <Box step={1} until={1} d={1.2} x={R.x} y={120} w={R.w} h={64} text="No reaction" color={COL.dim} />

    <Txt step={2} until={2} x={320} y={34} size={15} fill={COL.a}>Bell and food together, again and again</Txt>
    <Box step={2} until={2} d={0.3} x={30} y={70} w={150} h={64} text="Bell" color={COL.b} />
    <Box step={2} until={2} d={0.6} x={30} y={176} w={150} h={64} text="Food" color={COL.a} />
    <Arrow step={2} until={2} d={0.9} x1={188} y1={110} x2={R.x - 8} y2={142} marker={marker} />
    <Arrow step={2} until={2} d={1.1} x1={188} y1={206} x2={R.x - 8} y2={168} marker={marker} />
    <Box step={2} until={2} d={1.3} x={R.x} y={124} w={R.w} h={64} text="Salivation" color={COL.d} />
    <Mover step={2} until={2} path="M188 110L422 142" color={COL.b} dur={2} />
    <Mover step={2} until={2} path="M188 206L422 168" color={COL.a} dur={2} />

    <Txt step={3} until={3} x={320} y={34} size={15} fill={COL.d}>Learned! The bell alone now brings salivation</Txt>
    <Box step={3} until={3} d={0.3} x={30} y={120} w={150} h={64} text="Bell" color={COL.b} />
    <Arrow step={3} until={3} d={0.8} x1={188} y1={152} x2={R.x - 8} y2={152} marker={marker} color={COL.d} />
    <Box step={3} until={3} d={1.2} x={R.x} y={120} w={R.w} h={64} text="Salivation" color={COL.d} />

    <Txt step={4} until={4} x={320} y={34} size={15} fill={COL.e}>Advertisers pair a jingle with a happy scene</Txt>
    <Box step={4} until={4} d={0.3} x={30} y={70} w={150} h={64} text="Jingle" color={COL.b} />
    <Box step={4} until={4} d={0.6} x={30} y={176} w={150} h={64} text="Happy scene" color={COL.a} />
    <Arrow step={4} until={4} d={0.9} x1={188} y1={110} x2={R.x - 8} y2={142} marker={marker} />
    <Arrow step={4} until={4} d={1.1} x1={188} y1={206} x2={R.x - 8} y2={168} marker={marker} />
    <Box step={4} until={4} d={1.3} x={R.x} y={124} w={R.w} h={64} text="Good feeling" color={COL.d} />

    <Txt step={5} x={320} y={34} size={15} fill={COL.d}>Later the jingle alone brings the good feeling toward the brand</Txt>
    <Box step={5} d={0.3} x={30} y={120} w={150} h={64} text="Jingle" color={COL.b} />
    <Arrow step={5} d={0.8} x1={188} y1={152} x2={R.x - 8} y2={152} marker={marker} color={COL.d} />
    <Box step={5} d={1.2} x={R.x} y={120} w={R.w} h={64} text="Liking for brand" color={COL.d} />
  </>
)

// ---------- Perception ----------
const PS = [
  ['Exposure', 'Reaches the senses', 14, COL.b],
  ['Attention', 'We notice only a few', 7, COL.a],
  ['Interpretation', 'Meaning from experience', 4, COL.e],
  ['Retention', 'Stored in memory', 2, COL.d],
] as const
const Perception = ({ marker }: DP) => (
  <>
    {PS.map(([t, s, n, c], i) => {
      const x = 14 + i * 158
      return (
        <g key={t}>
          <Box step={i} d={0.2} x={x} y={150} w={140} h={60} text={t} color={c} size={14} />
          <Txt step={i} d={0.6} x={x + 70} y={236} size={12} fill={COL.dim}>{s}</Txt>
          {Array.from({ length: n }, (_, k) => (
            <Dot key={k} step={i} d={0.8 + k * 0.08} x={x + 26 + (k % 5) * 22} y={60 + Math.floor(k / 5) * 26} r={7} color={c} />
          ))}
          {i > 0 && <Arrow step={i} d={0.5} x1={x - 16} y1={180} x2={x - 2} y2={180} marker={marker} />}
        </g>
      )
    })}
    <Txt step={1} d={1.4} x={320} y={20} size={14} fill={COL.a}>Thousands of ads a day, but we notice few</Txt>
    <Txt step={4} x={320} y={278} size={14}>Selective exposure, attention, distortion and retention</Txt>
    <Txt step={4} d={0.6} x={320} y={300} size={14} fill={COL.a}>explain why two people see the same ad differently</Txt>
  </>
)

// ---------- Diffusion of innovations ----------
const bell = (z: number) => 260 - 190 * Math.exp((-z * z) / 2)
const bx = (z: number) => 330 + z * 85
const slice = (a: number, b: number) => {
  const zs = Array.from({ length: 13 }, (_, i) => a + ((b - a) * i) / 12)
  return `${bx(a)},260 ${zs.map((z) => `${bx(z).toFixed(1)},${bell(z).toFixed(1)}`).join(' ')} ${bx(b)},260`
}
const DIFF: { name: string; pct: string; a: number; b: number; col: string; say: string }[] = [
  { name: 'Innovators', pct: '2.5%', a: -3, b: -2, col: COL.e, say: 'Venturesome risk takers' },
  { name: 'Early adopters', pct: '13.5%', a: -2, b: -1, col: COL.b, say: 'Opinion leaders others respect' },
  { name: 'Early majority', pct: '34%', a: -1, b: 0, col: COL.d, say: 'Careful: adopt just before the average' },
  { name: 'Late majority', pct: '34%', a: 0, b: 1, col: COL.a, say: 'Sceptical: follow the trend' },
  { name: 'Laggards', pct: '16%', a: 1, b: 3, col: COL.c, say: 'Traditional: resist change' },
]
const Diffusion = () => {
  const outline = poly(Array.from({ length: 49 }, (_, i) => -3 + i * 0.125).map((z) => [bx(z), bell(z)] as [number, number]))
  return (
    <>
      <Draw step={0} path="M60 260L610 260" color={COL.dim} width={2} />
      <Draw step={0} d={0.3} path={outline} color={COL.ink} width={3} />
      <Txt step={0} d={1} x={335} y={314} size={12} fill={COL.dim}>Time of adoption →</Txt>
      {DIFF.map((s, i) => {
        const mid = (bx(s.a) + bx(s.b)) / 2
        const lx = i === 0 ? 112 : i === 4 ? 520 : mid
        return (
          <g key={s.name}>
            <Pop step={i + 1} d={0.1}>
              <polygon points={slice(s.a, s.b)} fill={s.col} opacity={0.75} stroke="#0b0b0e" strokeWidth={1.5} />
            </Pop>
            <Txt step={i + 1} d={0.3} x={lx} y={i === 0 ? 232 : 278} size={i === 0 ? 11.5 : 12} fill={s.col}>{s.name}</Txt>
            <Txt step={i + 1} d={0.5} x={lx} y={i === 0 ? 246 : 292} size={12} fill={COL.ink}>{s.pct}</Txt>
            <Txt step={i + 1} until={i + 1} d={0.7} x={335} y={36} size={15} fill={s.col}>{s.say}</Txt>
          </g>
        )
      })}
      <Txt step={6} x={335} y={36} size={15} fill={COL.ink}>Win innovators and early adopters first: the rest follow them</Txt>
    </>
  )
}

export const MORE: Record<string, Explainer> = {
  ...MORE3,
  'abc-analysis': {
    title: 'ABC analysis of inventory',
    Diagram: AbcAnalysis,
    scenes: [
      { say: 'A store holds a hundred kinds of items. Look at them by number first. Ten percent are A items, twenty percent B items, and seventy percent are C items.' },
      { say: 'Now look at the money. The A items, only ten percent of the items, make up seventy percent of the value used. B items make twenty percent, and the many C items just ten percent.' },
      { say: 'This is the eighty twenty idea. A few items carry most of the money, so those few deserve our attention.' },
      { say: 'So we control A items tightly, with frequent review and small orders. B items get moderate control. C items are kept simple, with bulk orders and little paperwork.' },
    ],
  },
  'control-chart': {
    title: 'Statistical quality control chart',
    Diagram: ControlChart,
    scenes: [
      { say: 'A control chart tracks a measurement taken from samples over time. First we draw the centre line, which is the average.' },
      { say: 'Then we add two limits. The upper control limit and the lower control limit are usually three sigma above and below the average.' },
      { say: 'Now we plot each sample. These points move up and down a little, but all stay inside the limits. That is natural variation, and the process is in control.' },
      { say: 'Suddenly a point jumps outside the upper limit. The process is out of control. We stop and find the cause before more defective goods are made.' },
    ],
  },
  'product-life-cycle': {
    title: 'The product life cycle',
    Diagram: LifeCycle,
    scenes: [
      { say: 'The product life cycle shows how the sales of a product change over time. Time runs along the bottom and sales go up the side.' },
      { say: 'First comes introduction. Sales are low because few people know the product, costs are high, and the firm usually makes a loss.' },
      { say: 'Then growth. Customers accept the product, sales and profit rise fast, and competitors enter the market.' },
      { say: 'At maturity, sales reach their peak and then level off. Competition is strong, so firms cut costs and defend their share.' },
      { say: 'Finally, decline. Sales fall as tastes change. The firm may drop the product or try to revive it.' },
    ],
  },
  'selling-process': {
    title: 'The personal selling process',
    Diagram: SalesProcess,
    scenes: [
      { say: 'A sale is built step by step. It starts with prospecting, which means finding people who need the product, can pay for it, and can decide to buy. Then pre-approach: plan the call before you make it.' },
      { say: 'Step three is the approach, the first contact with the buyer. A good start builds trust.' },
      { say: "Step four is the presentation and demonstration. Show how the product solves the buyer's problem." },
      { say: 'Step five is handling objections. Treat doubts as requests for information, and answer them calmly.' },
      { say: 'Step six is closing. Ask for the order, once the buyer is ready.' },
      { say: 'Step seven is follow-up. After the sale, check that the customer is happy. This brings repeat orders and new leads.' },
    ],
  },
  wacc: {
    title: 'Weighted average cost of capital',
    Diagram: Wacc,
    scenes: [
      { say: 'A firm raises money from several sources. Here, half is equity, ten percent is preference shares, and forty percent is debt.' },
      { say: 'Each source has its own cost. Equity costs fourteen percent, preference twelve percent, and debt only seven percent, after allowing for tax.' },
      { say: 'Multiply each cost by its weight. Equity gives seven, preference gives one point two, and debt gives two point eight.' },
      { say: 'Add them up. The weighted average cost of capital is eleven percent. A project must earn at least this much to be worth doing.' },
    ],
  },
  leverage: {
    title: 'Operating, financial and combined leverage',
    Diagram: Leverage,
    scenes: [
      { say: 'Start with sales of ten lakh rupees. Subtract variable cost of six lakh, and the contribution is four lakh.' },
      { say: 'Subtract fixed cost of two lakh and we reach EBIT of two lakh. Operating leverage is contribution divided by EBIT, which is two. It measures business risk.' },
      { say: 'Now subtract interest of fifty thousand to reach earnings before tax of one point five lakh. Financial leverage is EBIT divided by that figure, which is one point three three.' },
      { say: 'Combined leverage is the two multiplied together, two point six seven. So a ten percent rise in sales lifts earnings per share by about twenty six point seven percent, and a fall hurts just as much.' },
    ],
  },
  'capital-structure': {
    title: 'Capital structure theories',
    Diagram: CapStructure,
    scenes: [
      { say: 'The big question is whether the mix of debt and equity changes the overall cost of capital. Here the horizontal axis is the share of debt, and the vertical axis is the cost.' },
      { say: 'The net income approach says debt is cheaper than equity, so adding debt keeps lowering the overall cost. The best mix is maximum debt.' },
      { say: 'The net operating income approach says the overall cost does not change. As debt rises, shareholders ask for a higher return, which cancels the saving. So the mix does not matter.' },
      { say: 'The traditional approach is in between. The cost falls with moderate debt, reaches a lowest point, and then rises as risk grows. That lowest point is the optimum mix.' },
      { say: 'Modigliani and Miller, once tax is allowed for, say debt adds value equal to the tax saved on interest.' },
    ],
  },
  npv: {
    title: 'Net present value (NPV)',
    Diagram: Npv,
    scenes: [
      { say: 'A project costs one thousand rupees today and returns four hundred rupees every year for four years.' },
      { say: 'Money received later is worth less today, so we discount each amount at ten percent. The first becomes about three hundred and sixty four, and the last only about two hundred and seventy three.' },
      { say: 'The present values add up to about twelve hundred and sixty eight. Subtract the one thousand invested, and the net present value is about plus two hundred and sixty eight. It is above zero, so we accept the project.' },
    ],
  },
  'dividend-dates': {
    title: 'Dividend dates',
    Diagram: DividendDates,
    scenes: [
      { say: 'The first date is the declaration date. The board announces the dividend. A final dividend also needs approval at the annual general meeting.' },
      { say: "Next is the record date. Shareholders whose names are in the company's books on this day are the ones who get the dividend." },
      { say: 'The ex-dividend date comes with it. Under the present T plus one settlement it is the same day as the record date. Anyone who buys the share on or after it does not get this dividend, and the price usually drops by about the dividend amount.' },
      { say: "Finally the payment date, when the money reaches the shareholder's bank account. The law requires it within thirty days of declaration." },
    ],
  },
  'black-box': {
    title: 'The black box model',
    Diagram: BlackBox,
    scenes: [
      { say: 'Buying starts with stimuli. Some come from the marketer, the four Ps: product, price, place and promotion. Others come from the environment: the economy, technology, politics and culture.' },
      { say: "These enter the buyer's mind, which the model treats as a black box. Inside are attitudes, motives and the decision process, but we cannot see them directly." },
      { say: 'Out of the box come responses we can see: which product and brand is chosen, from which dealer, and when and how much is bought.' },
      { say: 'So the marketer sees only the inputs and the outputs, and must work out what happens inside from the pattern between them.' },
    ],
  },
  pavlov: {
    title: 'The learning (Pavlovian) model',
    Diagram: Pavlov,
    scenes: [
      { say: 'Ivan Pavlov noticed that food makes a dog salivate. This is a natural response, which needs no learning.' },
      { say: 'A bell on its own means nothing to the dog. It does not react.' },
      { say: 'Now Pavlov rang the bell every time he gave food. Bell and food together, again and again.' },
      { say: 'After many repeats, the bell alone makes the dog salivate. It has learned to link the bell with food.' },
      { say: 'Advertisers do the same. They pair a jingle with a happy scene, and viewers feel good.' },
      { say: 'Later, the jingle alone brings that good feeling, and it becomes attached to the brand. Repetition and reward build buying habits.' },
    ],
  },
  perception: {
    title: 'The perceptual process',
    Diagram: Perception,
    scenes: [
      { say: 'Perception begins with exposure. Thousands of messages reach our senses every day.' },
      { say: 'But we give attention to only a few of them. The rest pass by unnoticed.' },
      { say: 'Next is interpretation. We give meaning to what we noticed, using our past experience, beliefs and mood.' },
      { say: 'Finally retention. We store some of it in memory, usually the points that suit what we already believe.' },
      { say: 'At each stage we select. That is selective exposure, attention, distortion and retention. It is why two people can see the same ad and understand it differently.' },
    ],
  },
  diffusion: {
    title: 'Diffusion of innovations',
    Diagram: Diffusion,
    scenes: [
      { say: 'When a new product is launched, people do not all buy it at once. Adoption over time forms a bell shaped curve, described by E. M. Rogers.' },
      { say: 'The first two and a half percent are the innovators. They are venturesome and happy to take risks.' },
      { say: 'Next, thirteen and a half percent are early adopters. They are opinion leaders, and others watch what they do.' },
      { say: 'The early majority, thirty four percent, adopts just before the average buyer. They are careful.' },
      { say: 'The late majority, also thirty four percent, are sceptical. They follow once the trend is clear.' },
      { say: 'Last come the laggards, sixteen percent. They are traditional and resist change.' },
      { say: 'The lesson for marketers is to win the innovators and early adopters first, because the rest follow their lead.' },
    ],
  },
}
