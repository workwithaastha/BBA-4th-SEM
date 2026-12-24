import type { Explainer } from './explainers'
import { Arrow, Box, COL, Draw, Pop, Pulse, Txt } from './exkit'

type DP = { marker: string }

// ---------- Customer journey ----------
const JOURNEY: { name: string; how: string[]; col: string }[] = [
  { name: 'Awareness', how: ['Search, ads,', 'social, video'], col: COL.e },
  { name: 'Consideration', how: ['Website, reviews,', 'comparisons'], col: COL.b },
  { name: 'Conversion', how: ['Landing page,', 'easy checkout'], col: COL.d },
  { name: 'Retention', how: ['Email, offers,', 'good service'], col: COL.a },
  { name: 'Advocacy', how: ['Reviews, shares,', 'referrals'], col: COL.c },
]
const jx = (i: number) => 9 + i * 128
const CustomerJourney = ({ marker }: DP) => (
  <>
    {JOURNEY.map((s, i) => (
      <g key={s.name}>
        {i > 0 && <Arrow step={i} d={0} x1={jx(i - 1) + 110} y1={118} x2={jx(i) - 3} y2={118} marker={marker} />}
        <Box step={i} d={i > 0 ? 0.3 : 0} x={jx(i)} y={90} w={110} h={56} text={s.name} color={s.col} size={12.5} />
        <Txt step={i} d={0.7} x={jx(i) + 55} y={172} size={12} fill={COL.dim} weight={600}>{s.how[0]}</Txt>
        <Txt step={i} d={0.8} x={jx(i) + 55} y={188} size={12} fill={COL.dim} weight={600}>{s.how[1]}</Txt>
      </g>
    ))}
    <Txt step={0} until={0} d={0.4} x={320} y={50} size={15} fill={COL.e}>The customer first learns the brand exists</Txt>
    <Txt step={1} until={1} d={0.4} x={320} y={50} size={15} fill={COL.b}>Compares options and looks for proof</Txt>
    <Txt step={2} until={2} d={0.4} x={320} y={50} size={15} fill={COL.d}>Buys: the goal of the funnel</Txt>
    <Txt step={3} until={3} d={0.4} x={320} y={50} size={15} fill={COL.a}>Keeps the customer coming back</Txt>
    <Txt step={4} until={4} d={0.4} x={320} y={50} size={15} fill={COL.c}>A happy customer promotes the brand</Txt>
    <Draw step={5} path="M576 198L576 232L64 232L64 200" color={COL.c} dash="6 5" marker={marker} />
    <Txt step={5} d={0.5} x={330} y={262} size={15} fill={COL.c}>Advocates bring new customers, and the journey starts again</Txt>
  </>
)

// ---------- How a search engine works ----------
const SearchEngine = ({ marker }: DP) => (
  <>
    <Box step={0} x={30} y={28} w={170} h={64} text="1  Crawl" sub="Bots follow links" color={COL.b} />
    <Arrow step={1} x1={202} y1={60} x2={232} y2={60} marker={marker} />
    <Box step={1} d={0.3} x={235} y={28} w={170} h={64} text="2  Index" sub="Pages are stored" color={COL.a} />
    <Arrow step={2} x1={407} y1={60} x2={437} y2={60} marker={marker} />
    <Box step={2} d={0.3} x={440} y={28} w={170} h={64} text="3  Rank" sub="Best answer first" color={COL.d} />
    <Txt step={2} d={0.8} x={525} y={118} size={12} fill={COL.dim} weight={600}>Relevance, quality,</Txt>
    <Txt step={2} d={1} x={525} y={134} size={12} fill={COL.dim} weight={600}>links, speed, mobile</Txt>
    <Txt step={0} d={0.8} x={115} y={118} size={12} fill={COL.dim} weight={600}>Finds new and updated pages</Txt>
    <Txt step={1} d={0.8} x={320} y={118} size={12} fill={COL.dim} weight={600}>Understands the content</Txt>
    <Pop step={3}>
      <rect x={110} y={166} width={420} height={34} rx={17} fill={COL.box} stroke={COL.ink} strokeWidth={2} />
      <text x={134} y={188} fontSize={14} fontWeight={700} fill={COL.ink}>best running shoes under 3000</text>
    </Pop>
    {['Result 1: most relevant', 'Result 2', 'Result 3'].map((t, i) => (
      <Pop key={t} step={3} d={0.6 + i * 0.4}>
        <rect x={150} y={214 + i * 30} width={340} height={24} rx={6} fill={COL.box} stroke={i === 0 ? COL.d : COL.dim} strokeWidth={i === 0 ? 2.5 : 1.5} />
        <text x={166} y={231 + i * 30} fontSize={13} fontWeight={700} fill={i === 0 ? COL.d : COL.dim}>{t}</text>
      </Pop>
    ))}
    <Txt step={4} d={0.2} x={320} y={152} size={14} fill={COL.a}>SEO helps your page get crawled, indexed and ranked high</Txt>
    <Pulse step={4}>
      <rect x={150} y={214} width={340} height={24} rx={6} fill="none" stroke={COL.d} strokeWidth={3} />
    </Pulse>
  </>
)

// ---------- PPC auction ----------
const AD = [
  { key: 'A', bid: 10, qs: 8, col: COL.b },
  { key: 'B', bid: 15, qs: 4, col: COL.a },
]
const PpcAuction = () => (
  <>
    {AD.map((a, i) => {
      const y = 50 + i * 80
      const score = a.bid * a.qs
      return (
        <g key={a.key}>
          <Pop step={0}>
            <circle cx={44} cy={y + 18} r={18} fill={COL.box} stroke={a.col} strokeWidth={2.5} />
            <text x={44} y={y + 24} textAnchor="middle" fontSize={17} fontWeight={800} fill={a.col}>{a.key}</text>
          </Pop>
          <Txt step={0} d={0.4} x={76} y={y + 14} size={15} anchor="start">Bid Rs {a.bid}</Txt>
          <Txt step={0} d={0.8} x={76} y={y + 34} size={15} anchor="start" fill={COL.dim}>Quality Score {a.qs}</Txt>
          <Pop step={1} d={i * 0.5}>
            <rect x={300} y={y} width={score * 3.4} height={36} rx={8} fill={a.col} opacity={0.85} />
            <text x={300 + score * 3.4 + 10} y={y + 24} fontSize={16} fontWeight={800} fill={COL.ink}>{`${a.bid} x ${a.qs} = ${score}`}</text>
          </Pop>
        </g>
      )
    })}
    <Txt step={1} d={1.2} x={300} y={32} size={13} fill={COL.dim} anchor="start">Ad rank = bid x Quality Score</Txt>
    <Pop step={2}>
      <text x={595} y={74} textAnchor="end" fontSize={14} fontWeight={800} fill={COL.d}>Position 1</text>
    </Pop>
    <Pulse step={2} until={2}>
      <rect x={296} y={46} width={284} height={44} rx={10} fill="none" stroke={COL.d} strokeWidth={3} />
    </Pulse>
    <Txt step={3} x={320} y={236} size={15} fill={COL.ink}>A pays just enough to beat B: 60 / 8 = Rs 7.5 per click</Txt>
    <Txt step={3} d={0.6} x={320} y={262} size={14} fill={COL.a}>That is less than its Rs 10 bid, and only when someone clicks</Txt>
  </>
)

// ---------- Marketing metrics ----------
const MM: { name: string; val: string; col: string }[] = [
  { name: 'Impressions', val: '1,00,000', col: COL.e },
  { name: 'Clicks', val: '2,000', col: COL.b },
  { name: 'Sales', val: '100', col: COL.d },
  { name: 'Revenue', val: 'Rs 25,000', col: COL.a },
]
const MARKS = ['', 'CTR 2%', 'Conv. 5%', 'Rs 250 each']
const MarketingMetrics = ({ marker }: DP) => (
  <>
    <Txt step={0} x={320} y={36} size={17} fill={COL.c}>Ad spend: Rs 5,000</Txt>
    {MM.map((m, i) => (
      <g key={m.name}>
        {i > 0 && <Arrow step={i} x1={20 + i * 160 - 22} y1={138} x2={20 + i * 160 - 2} y2={138} marker={marker} />}
        <Box step={i} d={i > 0 ? 0.3 : 0} x={20 + i * 160} y={110} w={120} h={56} text={m.val} sub={m.name} color={m.col} size={15} />
        {i > 0 && <Txt step={i} d={0.7} x={20 + i * 160 - 12} y={98} size={12} fill={m.col}>{MARKS[i]}</Txt>}
      </g>
    ))}
    <Txt step={4} x={170} y={216} size={14} anchor="start">CPC = 5,000 / 2,000 = Rs 2.5</Txt>
    <Txt step={4} d={0.5} x={170} y={242} size={14} anchor="start">CPM = 5,000 / 1,00,000 x 1,000 = Rs 50</Txt>
    <Txt step={4} d={1} x={170} y={268} size={14} anchor="start">CPA = 5,000 / 100 = Rs 50</Txt>
    <Txt step={5} x={320} y={304} size={16} fill={COL.d}>ROAS = 25,000 / 5,000 = 5: every Rs 1 of ads brings Rs 5</Txt>
  </>
)

// ---------- A/B testing ----------
const AbTesting = ({ marker }: DP) => (
  <>
    <Box step={0} x={20} y={125} w={120} h={64} text="2,000" sub="visitors" color={COL.e} />
    <Arrow step={1} x1={142} y1={146} x2={252} y2={84} marker={marker} />
    <Arrow step={1} d={0.2} x1={142} y1={170} x2={252} y2={232} marker={marker} />
    <Box step={1} d={0.4} x={255} y={50} w={170} h={64} text="Version A" sub="'Buy now' button" color={COL.b} />
    <Box step={1} d={0.7} x={255} y={200} w={170} h={64} text="Version B" sub="'Get started' button" color={COL.a} />
    <Txt step={1} d={1} x={200} y={158} size={12} fill={COL.dim} weight={600}>random split</Txt>
    <Txt step={1} d={1.2} x={340} y={30} size={12} fill={COL.dim} weight={600}>1,000 visitors each, same time</Txt>
    <Pop step={2}>
      <rect x={455} y={64} width={80} height={32} rx={8} fill={COL.b} opacity={0.85} />
      <text x={545} y={86} fontSize={16} fontWeight={800} fill={COL.ink}>4%</text>
    </Pop>
    <Pop step={2} d={0.6}>
      <rect x={455} y={214} width={120} height={32} rx={8} fill={COL.a} opacity={0.85} />
      <text x={585} y={236} fontSize={16} fontWeight={800} fill={COL.ink}>6%</text>
    </Pop>
    <Txt step={2} d={1.2} x={455} y={46} size={12} fill={COL.dim} anchor="start" weight={600}>buy rate</Txt>
    <Pulse step={3}>
      <rect x={250} y={196} width={180} height={72} rx={14} fill="none" stroke={COL.d} strokeWidth={3.5} />
    </Pulse>
    <Txt step={3} d={0.3} x={340} y={166} size={16} fill={COL.d}>B wins</Txt>
    <Txt step={3} d={0.8} x={320} y={300} size={14}>Check the gap is real, show B to everyone, test one change at a time</Txt>
  </>
)

export const MORE3: Record<string, Explainer> = {
  'customer-journey': {
    title: 'The customer journey',
    Diagram: CustomerJourney,
    scenes: [
      { say: 'A customer does not buy at first sight. The journey starts with awareness. The person learns that the brand exists, through a search, an ad, a video or a friend.' },
      { say: 'Next is consideration. The customer compares options, reads reviews and visits the website. Useful content builds trust here.' },
      { say: 'Then comes conversion, the purchase itself. A clear landing page and an easy checkout stop buyers from leaving.' },
      { say: 'After the sale is retention. Email, offers and good service bring the customer back to buy again.' },
      { say: 'Last is advocacy. A happy customer leaves reviews and tells friends, and that is free promotion.' },
      { say: 'Those new people become aware of the brand, and the journey starts again. Digital marketing works on every stage.' },
    ],
  },
  'search-engine': {
    title: 'How a search engine works',
    Diagram: SearchEngine,
    scenes: [
      { say: 'A search engine works in three steps. First, crawling. Automated bots follow links from page to page and find new and updated pages.' },
      { say: 'Second, indexing. The engine stores what it found in a huge index, and works out what each page is about.' },
      { say: 'Third, ranking. When someone searches, the engine picks the best matches. It looks at relevance, quality of content, links from other sites, speed and mobile friendliness.' },
      { say: 'Here a person searches for running shoes. The results appear in order, with the page the engine thinks is the best answer first.' },
      { say: 'SEO means making your pages easy to crawl and index, and worth ranking high. The top results get most of the clicks.' },
    ],
  },
  'ppc-auction': {
    title: 'Pay-per-click ad auction',
    Diagram: PpcAuction,
    scenes: [
      { say: 'Two advertisers want the top spot for the same search. Advertiser A bids ten rupees and has a quality score of eight. Advertiser B bids fifteen rupees, but its quality score is only four.' },
      { say: 'The engine does not just take the highest bid. Ad rank is the bid multiplied by the quality score. A scores eighty. B scores sixty.' },
      { say: 'So A wins position one, even with the lower bid. Good ads and a good landing page can beat a bigger budget.' },
      { say: 'And A does not pay its full bid. It pays just enough to stay ahead of B, about sixty divided by eight, which is seven rupees fifty per click. It pays only when someone clicks.' },
    ],
  },
  'marketing-metrics': {
    title: 'Key digital marketing metrics',
    Diagram: MarketingMetrics,
    scenes: [
      { say: 'Let us take an example. A business spends five thousand rupees on ads. The ads are shown one lakh times. Those are the impressions.' },
      { say: 'Two thousand people click. Click through rate is clicks divided by impressions, which is two percent.' },
      { say: 'Of those clickers, one hundred buy. The conversion rate is one hundred divided by two thousand, which is five percent.' },
      { say: 'The sales bring in twenty five thousand rupees of revenue, which is two hundred and fifty rupees per sale.' },
      { say: 'Now the cost metrics. Cost per click is five thousand divided by two thousand, which is two rupees fifty. Cost per thousand impressions is fifty rupees. Cost per acquisition is five thousand divided by one hundred, which is fifty rupees.' },
      { say: 'Finally, return on ad spend is revenue divided by spend, twenty five thousand divided by five thousand, which is five. Every rupee spent on ads brought back five rupees.' },
    ],
  },
  'ab-testing': {
    title: 'A/B testing',
    Diagram: AbTesting,
    scenes: [
      { say: 'You want more people to buy from a page, and you are not sure which button works better. Instead of guessing, you test. Two thousand visitors are coming.' },
      { say: 'Visitors are split at random. Half see version A with a buy now button. The other half see version B with a get started button. Everything else is the same, and both run at the same time.' },
      { say: 'The results come in. Version A converts four percent of its visitors. Version B converts six percent.' },
      { say: 'Version B wins. After checking that the difference is real and not luck, show B to everyone. Then test the next single change, and keep improving.' },
    ],
  },
}
