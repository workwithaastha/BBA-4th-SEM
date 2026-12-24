import type { ComponentType } from 'react'
import { MORE } from './explainers2'
import { Arrow, Box, COL, Dot, Draw, Mover, Pop, Pulse, Spin, Txt, poly } from './exkit'

export type Scene = { say: string }
type DP = { marker: string }
export type Explainer = { title: string; scenes: Scene[]; Diagram: ComponentType<DP> }

// ---------- 1. Production system ----------
const ProductionSystem = ({ marker }: DP) => (
  <>
    {['Men', 'Materials', 'Machines', 'Money', 'Methods'].map((t, i) => (
      <Box key={t} step={0} d={0.2 + i * 0.35} x={20} y={30 + i * 50} w={118} h={38} text={t} color={COL.b} />
    ))}
    <Txt step={0} d={2.1} x={79} y={20} size={13} fill={COL.dim}>
      Inputs (the 5 Ms)
    </Txt>
    <Arrow step={1} x1={146} y1={150} x2={214} y2={150} marker={marker} />
    <Box step={1} d={0.5} x={220} y={70} w={210} h={160} text="Transformation" color={COL.a} size={17} />
    <Spin step={1} x={325} y={190} />
    <Txt step={1} d={1.6} x={325} y={58} size={14} fill={COL.a}>
      adds value
    </Txt>
    <Arrow step={2} x1={438} y1={150} x2={500} y2={150} marker={marker} />
    <Box step={2} d={0.5} x={506} y={92} w={118} h={40} text="Goods" color={COL.d} />
    <Box step={2} d={1.1} x={506} y={168} w={118} h={40} text="Services" color={COL.d} />
    <Txt step={2} d={1.6} x={565} y={228} size={13} fill={COL.dim}>
      Outputs
    </Txt>
    <Draw step={3} path="M565 236L565 304L79 304L79 276" color={COL.c} dash="6 6" marker={marker} width={2.5} />
    <Txt step={3} d={1.2} x={322} y={294} size={14} fill={COL.c}>
      Feedback: sales, complaints, quality checks
    </Txt>
  </>
)

// ---------- 2. EOQ ----------
const X0 = 80
const qx = (q: number) => X0 + (q - 2) * 29
const money = (v: number) => 262 - v * 0.55
const curve = (f: (q: number) => number) => poly(Array.from({ length: 37 }, (_, i) => 3 + i * 0.5).map((q) => [qx(q), money(f(q))] as [number, number]))
const ordering = (q: number) => 900 / q
const carrying = (q: number) => 9 * q
const total = (q: number) => ordering(q) + carrying(q)
const Eoq = () => (
  <>
    <Draw step={0} path="M70 270L70 40" color={COL.dim} width={2} />
    <Draw step={0} d={0.3} path="M70 270L610 270" color={COL.dim} width={2} />
    <Txt step={0} d={0.8} x={340} y={304} size={13} fill={COL.dim}>
      Order quantity (units per order) →
    </Txt>
    <Txt step={0} d={0.8} x={30} y={40} size={13} fill={COL.dim} anchor="start">
      Cost
    </Txt>
    <Draw step={1} d={0.3} path={curve(ordering)} color={COL.b} glow />
    <Txt step={1} d={1.2} x={262} y={112} fill={COL.b} size={14}>
      Ordering cost falls
    </Txt>
    <Draw step={2} d={0.3} path={poly([[qx(3), money(carrying(3))], [qx(20), money(carrying(20))]])} color={COL.c} glow />
    <Txt step={2} d={1.2} x={490} y={212} fill={COL.c} size={14}>
      Carrying cost rises
    </Txt>
    <Draw step={3} d={0.3} path={curve(total)} color={COL.a} width={4} glow />
    <Txt step={3} d={1.3} x={520} y={72} fill={COL.a} size={14}>
      Total cost
    </Txt>
    <Draw step={4} path={`M${qx(10)} ${money(total(10))}L${qx(10)} 270`} color={COL.d} dash="6 6" />
    <Dot step={4} d={0.6} x={qx(10)} y={money(total(10))} r={8} color={COL.d} />
    <Txt step={4} d={0.9} x={qx(10)} y={290} fill={COL.d} size={15}>
      EOQ
    </Txt>
    <Txt step={4} d={1.2} x={330} y={36} size={16} fill={COL.ink}>
      EOQ = √(2 × A × O ÷ C)  where ordering cost = carrying cost
    </Txt>
  </>
)

// ---------- 3. Inventory cycle ----------
const InventoryCycle = () => {
  const cyc = (x0: number, x1: number, top: number, bot: number) => `M${x0} ${top}L${x1} ${bot}`
  return (
    <>
      <Draw step={0} path="M70 280L70 40" color={COL.dim} width={2} />
      <Draw step={0} d={0.3} path="M70 280L610 280" color={COL.dim} width={2} />
      <Txt step={0} d={0.6} x={340} y={306} size={13} fill={COL.dim}>
        Time →
      </Txt>
      <Txt step={0} d={0.6} x={28} y={44} size={13} fill={COL.dim} anchor="start">
        Stock
      </Txt>
      <Draw step={0} d={0.8} path={cyc(70, 250, 70, 210)} color={COL.a} width={4} glow />
      <Txt step={0} until={3} d={1.8} x={150} y={52} size={14} fill={COL.a}>
        Stock falls as goods are used
      </Txt>
      <Draw step={1} path="M70 210L610 210" color={COL.c} dash="7 6" />
      <Txt step={1} d={0.9} x={590} y={228} size={14} fill={COL.c} anchor="end">
        Safety stock (buffer)
      </Txt>
      <Draw step={2} path="M70 130L610 130" color={COL.b} dash="7 6" />
      <Dot step={2} d={0.5} x={147} y={130} r={8} color={COL.b} />
      <Txt step={2} d={0.9} x={590} y={122} size={14} fill={COL.b} anchor="end">
        Reorder level: place the order here
      </Txt>
      <Draw step={3} path="M147 252L250 252" color={COL.d} width={3} />
      <Txt step={3} d={0.7} x={198} y={272} size={14} fill={COL.d}>
        Lead time
      </Txt>
      <Draw step={3} d={0.8} path="M250 210L250 70" color={COL.ink} dash="5 5" marker="url(#ah-inventory-cycle)" />
      <Txt step={3} d={1.3} x={300} y={86} size={14} fill={COL.ink} anchor="start">
        Delivery arrives
      </Txt>
      <Draw step={4} path={cyc(250, 430, 70, 210)} color={COL.a} width={4} />
      <Draw step={4} d={1} path={cyc(430, 600, 70, 202)} color={COL.a} width={4} />
      <Txt step={4} d={1.6} x={340} y={40} size={15}>
        ROL = maximum usage × maximum lead time
      </Txt>
    </>
  )
}

// ---------- 4. PERT / CPM ----------
const N = { 1: [60, 160], 2: [220, 78], 3: [220, 242], 4: [420, 160], 5: [580, 160] } as const
const Node = ({ step, d, n, color = COL.ink }: { step: number; d?: number; n: 1 | 2 | 3 | 4 | 5; color?: string }) => (
  <Pop step={step} d={d}>
    <circle cx={N[n][0]} cy={N[n][1]} r={20} fill={COL.box} stroke={color} strokeWidth={2.5} />
    <text x={N[n][0]} y={N[n][1] + 5} textAnchor="middle" fontSize={15} fontWeight={800} fill={COL.ink}>
      {n}
    </text>
  </Pop>
)
const edge = (a: 1 | 2 | 3 | 4 | 5, b: 1 | 2 | 3 | 4 | 5) => {
  const [x1, y1] = N[a]
  const [x2, y2] = N[b]
  const dx = x2 - x1
  const dy = y2 - y1
  const len = Math.hypot(dx, dy)
  return `M${x1 + (dx / len) * 22} ${y1 + (dy / len) * 22}L${x2 - (dx / len) * 25} ${y2 - (dy / len) * 25}`
}
const PertCpm = ({ marker }: DP) => (
  <>
    {([1, 2, 3, 4, 5] as const).map((n, i) => (
      <Node key={n} step={0} d={i * 0.25} n={n} />
    ))}
    <Draw step={0} d={1.4} path={edge(1, 2)} marker={marker} />
    <Draw step={0} d={1.6} path={edge(1, 3)} marker={marker} />
    <Draw step={0} d={1.8} path={edge(2, 4)} marker={marker} />
    <Draw step={0} d={2} path={edge(3, 4)} marker={marker} />
    <Draw step={0} d={2.2} path={edge(4, 5)} marker={marker} />
    <Txt step={0} d={2.4} x={128} y={104} size={13} fill={COL.dim}>A: 3 days</Txt>
    <Txt step={0} d={2.4} x={128} y={226} size={13} fill={COL.dim}>B: 5 days</Txt>
    <Txt step={0} d={2.4} x={338} y={104} size={13} fill={COL.dim}>C: 4 days</Txt>
    <Txt step={0} d={2.4} x={338} y={226} size={13} fill={COL.dim}>D: 6 days</Txt>
    <Txt step={0} d={2.4} x={500} y={146} size={13} fill={COL.dim}>E: 2 days</Txt>
    <Draw step={1} path={`${edge(1, 2)}${edge(2, 4)}${edge(4, 5)}`} color={COL.b} width={5} glow />
    <Txt step={1} until={1} d={1} x={320} y={30} size={16} fill={COL.b}>Path A-C-E: 3 + 4 + 2 = 9 days</Txt>
    <Draw step={2} path={`${edge(1, 3)}${edge(3, 4)}${edge(4, 5)}`} color={COL.c} width={5} glow />
    <Txt step={2} until={2} d={1} x={320} y={296} size={16} fill={COL.c}>Path B-D-E: 5 + 6 + 2 = 13 days</Txt>
    <Pulse step={3}>
      <Draw step={3} path={`${edge(1, 3)}${edge(3, 4)}${edge(4, 5)}`} color={COL.a} width={7} glow />
    </Pulse>
    <Txt step={3} d={0.8} x={320} y={30} size={16} fill={COL.a}>Critical path = longest path = 13 days</Txt>
    <Txt step={3} d={1.6} x={320} y={296} size={14} fill={COL.b}>A and C have 4 days of float (13 − 9)</Txt>
  </>
)

// ---------- 5. Break-even ----------
const bx = (u: number) => 70 + (u / 10000) * 500
const by = (m: number) => 270 - m * 0.00036
const BreakEven = () => (
  <>
    <Draw step={0} path="M70 270L70 40" color={COL.dim} width={2} />
    <Draw step={0} d={0.3} path="M70 270L600 270" color={COL.dim} width={2} />
    <Txt step={0} d={0.7} x={335} y={304} size={13} fill={COL.dim}>Units produced and sold →</Txt>
    <Txt step={0} d={0.7} x={28} y={40} size={13} fill={COL.dim} anchor="start">Rupees</Txt>
    <Draw step={0} d={1} path={`M70 ${by(100000)}L570 ${by(100000)}`} color={COL.c} />
    <Txt step={0} d={1.8} x={560} y={by(100000) + 18} size={14} fill={COL.c} anchor="end">Fixed cost Rs 1,00,000</Txt>
    <Draw step={1} d={0.3} path={`M70 ${by(100000)}L570 ${by(400000)}`} color={COL.a} width={3.5} />
    <Txt step={1} d={1.4} x={575} y={by(400000) + 24} size={14} fill={COL.a} anchor="end">Total cost</Txt>
    <Draw step={2} d={0.3} path={`M70 270L570 ${by(500000)}`} color={COL.b} width={3.5} />
    <Txt step={2} d={1.4} x={575} y={by(500000) - 10} size={14} fill={COL.b} anchor="end">Sales revenue (Rs 50 per unit)</Txt>
    <Dot step={3} d={0.4} x={bx(5000)} y={by(250000)} r={9} color={COL.d} />
    <Draw step={3} d={0.8} path={`M${bx(5000)} ${by(250000)}L${bx(5000)} 270`} color={COL.d} dash="6 6" />
    <Txt step={3} d={1.1} x={bx(5000)} y={292} size={15} fill={COL.d}>5,000 units</Txt>
    <Txt step={3} d={1.5} x={150} y={234} size={13} fill={COL.c}>LOSS</Txt>
    <Txt step={3} d={1.8} x={505} y={133} size={13} fill={COL.d}>PROFIT</Txt>
    <Txt step={3} d={0.6} x={bx(5000) + 14} y={by(250000) + 30} size={14} fill={COL.d} anchor="start">Break-even point</Txt>
    <Txt step={4} x={330} y={34} size={16}>BEP = Fixed cost ÷ (Price − Variable cost)</Txt>
    <Txt step={4} d={0.8} x={330} y={58} size={16} fill={COL.a}>= 1,00,000 ÷ (50 − 30) = 5,000 units</Txt>
  </>
)

// ---------- 6. Channels ----------
const Channels = ({ marker }: DP) => (
  <>
    <Box step={0} x={20} y={118} w={96} h={84} text="Producer" color={COL.a} />
    <Box step={0} d={0.4} x={524} y={118} w={96} h={84} text="Consumer" color={COL.b} />
    <Txt step={0} until={0} d={1} x={320} y={26} size={15} fill={COL.dim}>Zero-level channel (direct)</Txt>
    <Arrow step={0} until={0} d={1} x1={122} y1={160} x2={518} y2={160} marker={marker} color={COL.ink} />
    <Mover step={0} until={0} path="M122 160L518 160" color={COL.d} dur={2.5} />
    <Txt step={1} until={1} d={0.2} x={320} y={26} size={15} fill={COL.a}>One-level channel: through a retailer</Txt>
    <Arrow step={1} until={1} d={0.3} x1={122} y1={160} x2={268} y2={160} marker={marker} color={COL.a} />
    <Box step={1} until={1} d={0.8} x={274} y={130} w={92} h={60} text="Retailer" color={COL.e} size={14} />
    <Arrow step={1} until={1} d={1.2} x1={372} y1={160} x2={518} y2={160} marker={marker} color={COL.a} />
    <Txt step={2} d={0.2} x={320} y={26} size={15} fill={COL.a}>Two-level channel: wholesaler and retailer</Txt>
    <Arrow step={2} d={0.3} x1={122} y1={160} x2={180} y2={160} marker={marker} color={COL.d} />
    <Box step={2} d={0.7} x={186} y={130} w={110} h={60} text="Wholesaler" color={COL.c} size={14} />
    <Arrow step={2} d={1.1} x1={302} y1={160} x2={338} y2={160} marker={marker} color={COL.d} />
    <Box step={2} d={1.3} x={344} y={130} w={92} h={60} text="Retailer" color={COL.e} size={14} />
    <Arrow step={2} d={1.6} x1={442} y1={160} x2={518} y2={160} marker={marker} color={COL.d} />
    <Txt step={3} x={320} y={262} size={15} fill={COL.ink}>More middlemen: wider reach and less work for the producer,</Txt>
    <Txt step={3} d={0.5} x={320} y={286} size={15} fill={COL.ink}>but a higher price and less control.</Txt>
  </>
)

// ---------- 7. AIDAS ----------
const AIDAS = [
  ['A', 'Attention', 'An ad or display catches the eye', COL.a],
  ['I', 'Interest', 'The salesperson shows how it helps the buyer', COL.b],
  ['D', 'Desire', 'The buyer starts to want it', COL.c],
  ['A', 'Action', 'The buyer places the order', COL.d],
  ['S', 'Satisfaction', 'Good service brings repeat sales', COL.e],
] as const
const Aidas = () => (
  <>
    {AIDAS.map(([l, name, line, col], i) => {
      const w = 560 - i * 70
      return (
        <g key={name}>
          <Pop step={i} d={0.1}>
            <rect x={320 - w / 2} y={22 + i * 56} width={w} height={46} rx={12} fill={COL.box} stroke={col} strokeWidth={2.5} />
            <text x={320 - w / 2 + 18} y={52 + i * 56} fontSize={24} fontWeight={900} fill={col}>{l}</text>
            <text x={320 - w / 2 + 52} y={50 + i * 56} fontSize={16} fontWeight={800} fill={COL.ink}>{name}</text>
            <text x={320 + w / 2 - 14} y={50 + i * 56} fontSize={12.5} textAnchor="end" fill={COL.dim}>{line}</text>
          </Pop>
        </g>
      )
    })}
  </>
)

// ---------- 8. Time value of money ----------
const TVAL = [1000, 1100, 1210, 1331, 1464, 1611]
const Tvm = ({ marker }: DP) => (
  <>
    <Draw step={0} path="M50 270L610 270" color={COL.dim} width={2} />
    {TVAL.map((v, i) => {
      const h = (v / 1611) * 170
      const step = i === 0 ? 0 : 1
      return (
        <g key={i}>
          <Pop step={step} d={i === 0 ? 0.2 : i * 0.8}>
            <rect x={80 + i * 90} y={270 - h} width={56} height={h} rx={6} fill={i === 0 ? COL.b : COL.a} opacity={0.9} />
            <text x={108 + i * 90} y={262 - h} textAnchor="middle" fontSize={14} fontWeight={800} fill={COL.ink}>{v.toLocaleString('en-IN')}</text>
          </Pop>
          <Txt step={step} d={i === 0 ? 0.2 : i * 0.8} x={108 + i * 90} y={292} size={13} fill={COL.dim}>{i === 0 ? 'Today' : `Year ${i}`}</Txt>
        </g>
      )
    })}
    <Txt step={0} until={1} d={1} x={320} y={30} size={16} fill={COL.b}>Rs 1,000 invested today at 10% a year</Txt>
    <Txt step={2} until={2} x={320} y={30} size={16} fill={COL.a}>Compounding: FV = PV × (1 + r)ⁿ = 1,000 × 1.1⁵ = 1,611</Txt>
    <Draw step={3} path="M552 82C480 56 240 56 114 140" color={COL.d} dash="7 6" marker={marker} />
    <Txt step={3} d={0.8} x={330} y={22} size={15} fill={COL.d}>Discounting: PV = FV ÷ (1 + r)ⁿ</Txt>
    <Txt step={3} d={1.6} x={330} y={44} size={14} fill={COL.ink}>1,611 five years from now is worth 1,000 today</Txt>
  </>
)

// ---------- 9. Operating cycle ----------
const OC = [
  ['Raw material', 'stored 30 days', COL.b],
  ['Work in progress', '15 days', COL.a],
  ['Finished goods', '20 days', COL.c],
  ['Debtors', '40 days', COL.e],
  ['Cash', 'comes back', COL.d],
] as const
const ocPos = (i: number): [number, number] => {
  const a = ((-90 + i * 72) * Math.PI) / 180
  return [320 + Math.cos(a) * 150, 160 + Math.sin(a) * 112]
}
const OperatingCycle = ({ marker }: DP) => (
  <>
    {OC.map(([t, s, c], i) => {
      const [x, y] = ocPos(i)
      return <Box key={t} step={Math.min(i, 3)} d={i < 4 ? 0.2 : 0.2} x={x - 62} y={y - 24} w={124} h={48} text={t} sub={s} color={c} size={13} />
    })}
    {OC.map((_, i) => {
      const [x1, y1] = ocPos(i)
      const [x2, y2] = ocPos((i + 1) % 5)
      const dx = x2 - x1
      const dy = y2 - y1
      const t = Math.min(68 / Math.abs(dx || 1e-6), 30 / Math.abs(dy || 1e-6))
      return <Draw key={i} step={Math.min(i + 1, 3)} d={0.8} path={`M${x1 + dx * t} ${y1 + dy * t}L${x2 - dx * t} ${y2 - dy * t}`} marker={marker} color={COL.dim} />
    })}
    <Mover step={3} path={`M${ocPos(0)[0]} ${ocPos(0)[1]}L${ocPos(1)[0]} ${ocPos(1)[1]}L${ocPos(2)[0]} ${ocPos(2)[1]}L${ocPos(3)[0]} ${ocPos(3)[1]}L${ocPos(4)[0]} ${ocPos(4)[1]}Z`} dur={5} />
    <Txt step={0} until={3} d={1} x={320} y={190} size={15} fill={COL.dim}>Operating cycle</Txt>
    <Txt step={4} x={320} y={178} size={13} fill={COL.ink}>30 + 15 + 20 + 40 = 105 days</Txt>
    <Txt step={4} d={0.8} x={320} y={198} size={13} fill={COL.c}>− 35 days supplier credit</Txt>
    <Txt step={4} d={1.6} x={320} y={220} size={14} fill={COL.a}>= 70 days net cycle</Txt>
  </>
)

// ---------- 10. Decision process ----------
const DP5 = [
  ['Need recognition', 'My phone is slow', COL.a],
  ['Information search', 'Reviews, friends, shops', COL.b],
  ['Evaluation', 'Compare price and features', COL.c],
  ['Purchase', 'Choose brand and shop', COL.d],
  ['Post-purchase', 'Happy? Doubts?', COL.e],
] as const
const DecisionProcess = ({ marker }: DP) => (
  <>
    {DP5.map(([t, s, c], i) => (
      <g key={t}>
        <Pop step={i} d={0.1}>
          <rect x={14 + i * 124} y={100} width={116} height={92} rx={12} fill={COL.box} stroke={c} strokeWidth={2.5} />
          <text x={72 + i * 124} y={126} textAnchor="middle" fontSize={11} fontWeight={800} fill={c}>{`STEP ${i + 1}`}</text>
          <text x={72 + i * 124} y={148} textAnchor="middle" fontSize={13} fontWeight={800} fill={COL.ink}>{t}</text>
          <text x={72 + i * 124} y={172} textAnchor="middle" fontSize={10.5} fill={COL.dim}>{s}</text>
        </Pop>
        {i > 0 && <Arrow step={i} d={0.5} x1={i * 124 - 8} y1={146} x2={i * 124 + 14} y2={146} marker={marker} />}
      </g>
    ))}
    <Draw step={5} path="M588 200C588 280 72 280 72 200" color={COL.c} dash="7 6" marker={marker} />
    <Txt step={5} d={0.8} x={330} y={268} size={14} fill={COL.c}>Experience feeds the next decision: loyalty or switching</Txt>
    <Txt step={5} d={1.4} x={330} y={60} size={15} fill={COL.ink}>Marketers can help the buyer at every step</Txt>
  </>
)

// ---------- 11. Maslow ----------
const MS = [
  ['Physiological', 'Food, water, shelter', COL.c],
  ['Safety', 'Security, insurance, health', COL.a],
  ['Social', 'Friends, family, belonging', COL.d],
  ['Esteem', 'Status, respect, recognition', COL.b],
  ['Self-actualisation', 'Growth and fulfilment', COL.e],
] as const
const half = (y: number) => 62 + (y - 44) * 0.78
const Maslow = () => (
  <>
    {MS.map(([t, s, c], i) => {
      const bot = 290 - i * 50
      const top = bot - 46
      const pts = `${320 - half(top)},${top} ${320 + half(top)},${top} ${320 + half(bot)},${bot} ${320 - half(bot)},${bot}`
      return (
        <Pop key={t} step={i} d={0.1}>
          <polygon points={pts} fill={COL.box} stroke={c} strokeWidth={2.5} />
          <text x={320} y={top + 21} textAnchor="middle" fontSize={i === 4 ? 12 : 15} fontWeight={800} fill={COL.ink}>{t}</text>
          <text x={320} y={top + 38} textAnchor="middle" fontSize={10.5} fill={COL.dim}>{s}</text>
        </Pop>
      )
    })}
    <Txt step={5} x={320} y={22} size={15} fill={COL.a}>A higher need matters only after the lower ones are met</Txt>
  </>
)

// ---------- registry ----------
export const EXPLAINERS: Record<string, Explainer> = {
  ...MORE,
  'production-system': {
    title: 'How a production system works',
    Diagram: ProductionSystem,
    scenes: [
      { say: 'Every business is a conversion system. First come the inputs: men, materials, machines, money and methods. We call these the five Ms.' },
      { say: 'The inputs enter the transformation process. Here they are cut, mixed, assembled or delivered, and that is where value is added.' },
      { say: 'Out of the process come the outputs. These are the goods we can touch, and the services we provide.' },
      { say: 'Finally, feedback such as sales figures, complaints and quality checks flows back to the start, so that the next round is better.' },
    ],
  },
  eoq: {
    title: 'Economic Order Quantity (EOQ)',
    Diagram: Eoq,
    scenes: [
      { say: 'How much should a firm order each time? Look at this graph. Along the bottom is the order quantity, and up the side is the cost.' },
      { say: 'Every order costs money to place. If we order in big lots, we place fewer orders, so the ordering cost falls as the quantity grows.' },
      { say: 'But big lots mean more stock sitting in the store. Storage, insurance and interest cost more, so the carrying cost rises with the quantity.' },
      { say: 'Add the two together and we get the total cost curve. It falls at first, and then rises again, like the letter U.' },
      { say: 'The lowest point of that curve is the economic order quantity. At this point, the ordering cost equals the carrying cost. That is the best order size.' },
    ],
  },
  'inventory-cycle': {
    title: 'Reorder level, lead time and safety stock',
    Diagram: InventoryCycle,
    scenes: [
      { say: 'Stock starts high and falls steadily as materials are used up in production.' },
      { say: 'We never want to touch zero. So we keep a buffer called the safety stock, to protect us from late deliveries or sudden demand.' },
      { say: 'The reorder level is the stock level at which we place a new order. When the stock falls to this line, the purchase department sends the order.' },
      { say: 'Lead time is the gap between placing the order and receiving it. A good reorder level makes the delivery arrive just as the stock reaches the safety level, and the stock jumps back up.' },
      { say: 'Then the cycle repeats. The reorder level is the maximum usage multiplied by the maximum lead time.' },
    ],
  },
  'pert-cpm': {
    title: 'Critical path in PERT and CPM',
    Diagram: PertCpm,
    scenes: [
      { say: 'A project is drawn as a network. The circles are events, the arrows are activities, and each activity has a time. Here activities A to E take between two and six days.' },
      { say: 'Look at the first route: A, then C, then E. It takes three plus four plus two, so nine days.' },
      { say: 'The second route is B, then D, then E. It takes five plus six plus two, so thirteen days.' },
      { say: 'The project cannot finish before the longest route is complete. So this is the critical path, thirteen days. Delay any activity on it and the whole project is late. Activities A and C have four days of spare time, called float.' },
    ],
  },
  'break-even': {
    title: 'Break-even analysis',
    Diagram: BreakEven,
    scenes: [
      { say: 'A firm has fixed costs that must be paid even if it sells nothing. Here the fixed cost is one lakh rupees, so it is a flat line.' },
      { say: 'Each unit made adds variable cost. So the total cost line starts at the fixed cost and climbs with the output.' },
      { say: 'Revenue starts at zero and rises with every unit sold, at fifty rupees a unit.' },
      { say: 'Where revenue meets total cost is the break-even point. Below it the firm makes a loss. Above it, the firm makes a profit.' },
      { say: 'The formula is fixed cost divided by the contribution per unit. One lakh divided by twenty gives five thousand units.' },
    ],
  },
  channels: {
    title: 'Marketing channels: zero, one and two level',
    Diagram: Channels,
    scenes: [
      { say: 'A marketing channel is the route goods take from the producer to the consumer. In a zero-level channel, the producer sells directly to the consumer, with no middlemen.' },
      { say: 'In a one-level channel there is one middleman, usually a retailer, who buys from the producer and sells to the consumer.' },
      { say: 'In a two-level channel the goods pass through a wholesaler first, and then a retailer, before they reach the consumer.' },
      { say: 'More middlemen give wider reach and less work for the producer, but the price goes up and the producer has less control.' },
    ],
  },
  aidas: {
    title: 'The AIDAS theory of selling',
    Diagram: Aidas,
    scenes: [
      { say: 'A sale moves through five stages. First is Attention. The buyer must notice us, through an advertisement, a display or a friendly greeting.' },
      { say: 'Next is Interest. The salesperson shows how the product helps this particular buyer.' },
      { say: 'Then comes Desire. The buyer starts to really want the product and feel that it is the right one.' },
      { say: 'Then Action. The buyer decides and places the order. This is the close of the sale.' },
      { say: 'The last letter, S, stands for Satisfaction. After the sale, good service keeps the customer happy and brings repeat orders.' },
    ],
  },
  tvm: {
    title: 'Time value of money',
    Diagram: Tvm,
    scenes: [
      { say: 'Suppose you put one thousand rupees in the bank today, at ten percent interest a year.' },
      { say: 'After one year it becomes eleven hundred. In the second year interest is earned on the interest too, so it grows faster each year.' },
      { say: 'This is compounding. The future value is the present value multiplied by one plus the rate, raised to the number of years. After five years it is sixteen hundred and eleven rupees.' },
      { say: 'Now go backwards. This is discounting. Sixteen hundred and eleven rupees, five years from now, is worth only one thousand rupees today. That is why money today is worth more than money tomorrow.' },
    ],
  },
  'operating-cycle': {
    title: 'The operating (cash) cycle',
    Diagram: OperatingCycle,
    scenes: [
      { say: 'The operating cycle starts when the firm buys raw material and keeps it in store. Here it stays for thirty days.' },
      { say: 'Then the material is worked on and becomes work in progress. That takes another fifteen days.' },
      { say: 'It then waits as finished goods for twenty days before it is sold.' },
      { say: 'The sale is made on credit, so the money stays with debtors for forty days. Finally the cash comes in, and the cycle begins again.' },
      { say: 'Add the four stages: one hundred and five days. The firm gets thirty five days of credit from its suppliers, so the net operating cycle is seventy days. Working capital must cover this period.' },
    ],
  },
  'decision-process': {
    title: 'Consumer decision-making process',
    Diagram: DecisionProcess,
    scenes: [
      { say: 'It begins with need recognition. The buyer feels a gap between what they have and what they want. For example, my phone is too slow.' },
      { say: 'Next, information search. The buyer asks friends, reads reviews and visits shops.' },
      { say: 'Then evaluation of alternatives. The buyer compares brands on price, features and quality.' },
      { say: 'Then the purchase decision. The buyer picks the brand, the shop and the way to pay.' },
      { say: 'Last is post-purchase behaviour. If the buyer is satisfied, they may buy again. If doubts arise, that is cognitive dissonance.' },
      { say: 'That experience feeds into the next decision, creating loyalty or a switch to another brand. A smart marketer supports the buyer at every step.' },
    ],
  },
  maslow: {
    title: "Maslow's hierarchy of needs",
    Diagram: Maslow,
    scenes: [
      { say: 'Maslow said human needs form a pyramid. At the base are physiological needs: food, water and shelter.' },
      { say: 'Above them are safety needs: security, health and insurance.' },
      { say: 'Next come social needs: friendship, family and a sense of belonging.' },
      { say: 'Then esteem needs: status, respect and recognition. Many luxury brands appeal to this level.' },
      { say: 'At the top is self-actualisation: personal growth and fulfilling your potential.' },
      { say: 'The key idea is that a higher need matters only after the lower ones are met. Marketers choose the level their product serves.' },
    ],
  },
}
export const hasExplainer = (id: string) => id in EXPLAINERS
