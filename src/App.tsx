import React, { useMemo, useState } from 'react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  ResponsiveContainer,
  Legend,
  AreaChart,
  Area,
} from 'recharts';
import {
  Brain,
  Wallet,
  TrendingUp,
  ShieldAlert,
  RefreshCw,
} from 'lucide-react';

type Asset = {
  key: string;
  name: string;
  baseWeight: number;
  price: number;
  rsi: number;
  macd: number;
  vol: number;
};

/* ---------- Simple local UI components for StackBlitz ---------- */

const pageBg = '#f8fafc';
const cardBg = '#ffffff';
const borderColor = '#e2e8f0';
const textMain = '#334155';
const textSoft = '#64748b';

const Card = ({
  children,
  style = {},
}: {
  children: React.ReactNode;
  style?: React.CSSProperties;
}) => (
  <div
    style={{
      border: `1px solid ${borderColor}`,
      borderRadius: 18,
      background: cardBg,
      boxShadow: '0 2px 10px rgba(15, 23, 42, 0.06)',
      ...style,
    }}
  >
    {children}
  </div>
);

const CardHeader = ({ children }: { children: React.ReactNode }) => (
  <div style={{ padding: '18px 18px 0 18px' }}>{children}</div>
);

const CardContent = ({ children }: { children: React.ReactNode }) => (
  <div style={{ padding: 18 }}>{children}</div>
);

const CardTitle = ({ children }: { children: React.ReactNode }) => (
  <h3
    style={{
      margin: 0,
      fontSize: 20,
      fontWeight: 700,
      color: textMain,
    }}
  >
    {children}
  </h3>
);

const Button = ({
  children,
  onClick,
}: {
  children: React.ReactNode;
  onClick?: () => void;
}) => (
  <button
    onClick={onClick}
    style={{
      display: 'inline-flex',
      alignItems: 'center',
      gap: 8,
      padding: '12px 18px',
      borderRadius: 14,
      border: '2px solid #111827',
      background: '#ffffff',
      cursor: 'pointer',
      fontSize: 16,
      fontWeight: 600,
      color: '#111827',
    }}
  >
    {children}
  </button>
);

const Badge = ({
  children,
  signal,
}: {
  children: React.ReactNode;
  signal: string;
}) => {
  let bg = '#fef3c7';
  let color = '#92400e';
  let border = '#fcd34d';

  if (signal === 'BUY') {
    bg = '#dcfce7';
    color = '#166534';
    border = '#86efac';
  } else if (signal === 'SELL') {
    bg = '#fee2e2';
    color = '#991b1b';
    border = '#fca5a5';
  }

  return (
    <span
      style={{
        background: bg,
        color,
        border: `1px solid ${border}`,
        padding: '4px 10px',
        borderRadius: 999,
        fontSize: 12,
        fontWeight: 700,
      }}
    >
      {children}
    </span>
  );
};

const Input = ({
  value,
  onChange,
  type = 'text',
}: {
  value: string | number;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  type?: string;
}) => (
  <input
    type={type}
    value={value}
    onChange={onChange}
    style={{
      padding: '8px 10px',
      borderRadius: 8,
      border: '1px solid #cbd5e1',
      fontSize: 16,
      width: 220,
    }}
  />
);

const Progress = ({ value }: { value: number }) => (
  <div
    style={{
      width: '100%',
      height: 8,
      background: '#e5e7eb',
      borderRadius: 999,
      overflow: 'hidden',
    }}
  >
    <div
      style={{
        width: `${Math.max(0, Math.min(100, value))}%`,
        height: '100%',
        background: '#2f7d1f',
      }}
    />
  </div>
);

/* ---------- Demo data ---------- */

const assets: Asset[] = [
  {
    key: 'BTC',
    name: 'Bitcoin',
    baseWeight: 25,
    price: 68000,
    rsi: 58,
    macd: 1.1,
    vol: 0.42,
  },
  {
    key: 'ETH',
    name: 'Ethereum',
    baseWeight: 25,
    price: 3400,
    rsi: 61,
    macd: 1.3,
    vol: 0.48,
  },
  {
    key: 'SOL',
    name: 'Solana',
    baseWeight: 15,
    price: 145,
    rsi: 54,
    macd: 0.9,
    vol: 0.62,
  },
  {
    key: 'LINK',
    name: 'Chainlink',
    baseWeight: 20,
    price: 18,
    rsi: 49,
    macd: 0.4,
    vol: 0.55,
  },
  {
    key: 'AVAX',
    name: 'Avalanche',
    baseWeight: 15,
    price: 39,
    rsi: 45,
    macd: 0.2,
    vol: 0.66,
  },
];

/* ---------- Helper functions ---------- */

function clamp(v: number, min: number, max: number) {
  return Math.max(min, Math.min(max, v));
}

function normalize(weights: number[]) {
  const total = weights.reduce((a, b) => a + b, 0);
  return weights.map((w) => (w / total) * 100);
}

function signalFromScore(score: number) {
  if (score >= 0.58) return 'BUY';
  if (score <= 0.42) return 'SELL';
  return 'HOLD';
}

function riskLabel(weightedRisk: number) {
  if (weightedRisk < 48) return 'Low';
  if (weightedRisk < 58) return 'Medium';
  return 'High';
}

function buildScore(
  asset: Pick<Asset, 'rsi' | 'macd' | 'vol'>,
  marketMood: number,
  riskTolerance: number,
  sentimentBoost: number
) {
  const trendFactor = clamp((asset.rsi - 40) / 40, 0, 1) * 0.35;
  const macdFactor = clamp(asset.macd / 1.5, 0, 1) * 0.2;
  const riskPenalty = asset.vol * (1 - riskTolerance) * 0.35;
  const marketFactor = marketMood * 0.15;
  const sentimentFactor = sentimentBoost * 0.15;
  const raw =
    0.35 +
    trendFactor +
    macdFactor +
    marketFactor +
    sentimentFactor -
    riskPenalty;
  return clamp(raw, 0, 1);
}

function allocationFromSignal(
  asset: Pick<Asset, 'baseWeight'>,
  signal: string,
  score: number
) {
  let weight = asset.baseWeight;
  if (signal === 'BUY') weight += 5 + score * 5;
  if (signal === 'SELL') weight -= 5 + (1 - score) * 5;
  return clamp(weight, 5, 40);
}

function buildSeries(startValue: number, performanceBias: number) {
  const months = [
    'Jan',
    'Feb',
    'Mar',
    'Apr',
    'May',
    'Jun',
    'Jul',
    'Aug',
    'Sep',
    'Oct',
    'Nov',
    'Dec',
  ];

  let ai = startValue;
  let hold = startValue;

  return months.map((m, i) => {
    const aiGrowth =
      0.008 +
      performanceBias * 0.01 +
      Math.sin(i / 2) * 0.01 +
      (i % 4 === 0 ? 0.012 : -0.002);

    const holdGrowth =
      0.006 + Math.cos(i / 2.2) * 0.012 + (i % 5 === 0 ? -0.015 : 0.003);

    ai = ai * (1 + aiGrowth);
    hold = hold * (1 + holdGrowth);

    return {
      month: m,
      ai: Math.round(ai),
      hold: Math.round(hold),
      spread: Math.round(ai - hold),
    };
  });
}

/* ---------- Main component ---------- */

export default function App() {
  const [capital, setCapital] = useState<number>(10000);
  const [marketMood, setMarketMood] = useState<number>(55);
  const [riskTolerance, setRiskTolerance] = useState<number>(60);
  const [sentimentBoost, setSentimentBoost] = useState<number>(50);
  const [runId, setRunId] = useState(0);
  const [isRunning, setIsRunning] = useState(false);

  const mood = marketMood / 100;
  const risk = riskTolerance / 100;
  const sentiment = sentimentBoost / 100;

  const modelOutput = useMemo(() => {
    const rows = assets.map((asset) => {
      const score = buildScore(asset, mood, risk, sentiment);
      const signal = signalFromScore(score);
      const targetWeight = allocationFromSignal(asset, signal, score);

      return {
        ...asset,
        aiScore: score,
        signal,
        targetWeight,
      };
    });

    const normalized = normalize(rows.map((r) => r.targetWeight));
    const finalRows = rows.map((r, idx) => ({
      ...r,
      finalWeight: Number(normalized[idx].toFixed(1)),
    }));

    const weightedRisk = finalRows.reduce(
      (acc, r) => acc + (r.finalWeight / 100) * r.vol,
      0
    );

    const buyCount = finalRows.filter((r) => r.signal === 'BUY').length;

    const expectedReturn = Number(
      (8 + buyCount * 1.2 + mood * 6 - weightedRisk * 5).toFixed(2)
    );

    const sharpe = Number(
      (0.9 + mood * 0.7 + risk * 0.4 - weightedRisk * 0.5).toFixed(2)
    );

    const maxDrawdown = Number((12 + weightedRisk * 18 - risk * 4).toFixed(2));

    const performanceBias = (expectedReturn - 8) / 10;
    const series = buildSeries(Number(capital), performanceBias);
    const topPick = [...finalRows].sort((a, b) => b.aiScore - a.aiScore)[0]
      ?.key;

    return {
      rows: finalRows,
      expectedReturn,
      sharpe,
      maxDrawdown,
      weightedRisk: Number((weightedRisk * 100).toFixed(2)),
      riskLevel: riskLabel(Number((weightedRisk * 100).toFixed(2))),
      topPick,
      series,
    };
  }, [capital, mood, risk, sentiment, runId]);

  const runSimulation = () => {
    setIsRunning(true);
    setTimeout(() => {
      setRunId((x) => x + 1);
      setIsRunning(false);
    }, 700);
  };

  return (
    <div
      style={{
        minHeight: '100vh',
        background: pageBg,
        padding: 24,
        fontFamily:
          'Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
        color: textSoft,
      }}
    >
      <div
        style={{
          maxWidth: 1320,
          margin: '0 auto',
          display: 'grid',
          gap: 24,
        }}
      >
        {/* Top section */}
        <div
          style={{
            display: 'grid',
            gap: 24,
            gridTemplateColumns: '2fr 1fr',
          }}
        >
          <Card>
            <CardHeader>
              <CardTitle>
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 10,
                    fontSize: 26,
                  }}
                >
                  <Brain size={26} />
                  AI-Based Smart Portfolio Optimization Model
                </div>
              </CardTitle>
              <p
                style={{
                  fontSize: 16,
                  color: textSoft,
                  marginTop: 14,
                  marginBottom: 8,
                }}
              >
                Демонстрационен модел за дипломна работа: пазарни данни +
                технически индикатори + AI сигнал + автоматично ребалансиране.
              </p>
              <p
                style={{
                  fontSize: 15,
                  fontWeight: 600,
                  color: '#475569',
                  marginTop: 0,
                }}
              >
                AI моделът увеличава експозицията към активи с по-висок
                потенциал и намалява риска чрез диверсификация.
              </p>
            </CardHeader>

            <CardContent>
              <div
                style={{
                  display: 'grid',
                  gap: 24,
                  gridTemplateColumns: '1fr 1fr',
                  alignItems: 'start',
                }}
              >
                {/* Controls */}
                <div style={{ display: 'grid', gap: 18 }}>
                  <div>
                    <label
                      style={{
                        display: 'block',
                        marginBottom: 8,
                        fontSize: 14,
                        fontWeight: 600,
                        color: textMain,
                      }}
                    >
                      Начален капитал (USD)
                    </label>
                    <Input
                      type="number"
                      value={capital}
                      onChange={(e) =>
                        setCapital(
                          e.target.value === '' ? 0 : Number(e.target.value)
                        )
                      }
                    />
                  </div>

                  <div>
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        marginBottom: 8,
                        fontSize: 14,
                      }}
                    >
                      <span>Пазарен тренд</span>
                      <span>{marketMood}%</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      step={1}
                      value={marketMood}
                      onChange={(e) => setMarketMood(Number(e.target.value))}
                      style={{ width: '100%' }}
                    />
                  </div>

                  <div>
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        marginBottom: 8,
                        fontSize: 14,
                      }}
                    >
                      <span>Риск толеранс</span>
                      <span>{riskTolerance}%</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      step={1}
                      value={riskTolerance}
                      onChange={(e) => setRiskTolerance(Number(e.target.value))}
                      style={{ width: '100%' }}
                    />
                  </div>

                  <div>
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        marginBottom: 8,
                        fontSize: 14,
                      }}
                    >
                      <span>Sentiment / On-chain boost</span>
                      <span>{sentimentBoost}%</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      step={1}
                      value={sentimentBoost}
                      onChange={(e) =>
                        setSentimentBoost(Number(e.target.value))
                      }
                      style={{ width: '100%' }}
                    />
                  </div>

                  <div>
                    <Button onClick={runSimulation}>
                      <RefreshCw size={18} />
                      {isRunning
                        ? 'Изчисляване...'
                        : 'Стартирай AI оптимизация'}
                    </Button>
                  </div>
                </div>

                {/* Metrics */}
                <div
                  style={{
                    display: 'grid',
                    gap: 16,
                    gridTemplateColumns: '1fr 1fr',
                  }}
                >
                  <Card>
                    <CardContent>
                      <div style={{ fontSize: 14, color: textSoft }}>
                        Очаквана доходност
                      </div>
                      <div
                        style={{
                          marginTop: 8,
                          fontSize: 30,
                          fontWeight: 700,
                          color: textMain,
                        }}
                      >
                        {modelOutput.expectedReturn}%
                      </div>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardContent>
                      <div style={{ fontSize: 14, color: textSoft }}>
                        Sharpe ratio
                      </div>
                      <div
                        style={{
                          marginTop: 8,
                          fontSize: 30,
                          fontWeight: 700,
                          color: textMain,
                        }}
                      >
                        {modelOutput.sharpe}
                      </div>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardContent>
                      <div style={{ fontSize: 14, color: textSoft }}>
                        Портфейлен риск
                      </div>
                      <div
                        style={{
                          marginTop: 8,
                          fontSize: 30,
                          fontWeight: 700,
                          color: textMain,
                        }}
                      >
                        {modelOutput.weightedRisk}%
                      </div>
                      <div
                        style={{ fontSize: 14, color: textSoft, marginTop: 6 }}
                      >
                        Risk level: {modelOutput.riskLevel}
                      </div>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardContent>
                      <div style={{ fontSize: 14, color: textSoft }}>
                        Max drawdown
                      </div>
                      <div
                        style={{
                          marginTop: 8,
                          fontSize: 30,
                          fontWeight: 700,
                          color: textMain,
                        }}
                      >
                        -{modelOutput.maxDrawdown}%
                      </div>
                    </CardContent>
                  </Card>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* How it works */}
          <Card>
            <CardHeader>
              <CardTitle>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Wallet size={20} />
                  Как работи моделът
                </div>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div
                style={{
                  display: 'grid',
                  gap: 12,
                  fontSize: 14,
                  color: '#475569',
                }}
              >
                <div
                  style={{ background: pageBg, borderRadius: 12, padding: 12 }}
                >
                  1. Събира входни данни: цена, обем, RSI, MACD, волатилност.
                </div>
                <div
                  style={{ background: pageBg, borderRadius: 12, padding: 12 }}
                >
                  2. AI модулът изчислява score за всеки актив.
                </div>
                <div
                  style={{ background: pageBg, borderRadius: 12, padding: 12 }}
                >
                  3. Генерира сигнал: <b>BUY</b>, <b>HOLD</b> или <b>SELL</b>.
                </div>
                <div
                  style={{ background: pageBg, borderRadius: 12, padding: 12 }}
                >
                  4. Портфейлът се ребалансира според риска и очакваната
                  доходност.
                </div>
                <div
                  style={{ background: pageBg, borderRadius: 12, padding: 12 }}
                >
                  5. Сравнява се с пасивна стратегия тип Buy & Hold.
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Asset cards */}
        <Card>
          <CardHeader>
            <CardTitle>AI сигнали и нова алокация</CardTitle>
            <p style={{ fontSize: 14, color: textSoft, marginTop: 10 }}>
              Комбинирана оценка на база RSI, MACD, волатилност и пазарен
              sentiment.
            </p>
          </CardHeader>
          <CardContent>
            <div
              style={{
                display: 'grid',
                gap: 16,
                gridTemplateColumns: 'repeat(5, 1fr)',
              }}
            >
              {modelOutput.rows.map((row) => (
                <Card
                  key={row.key}
                  style={{
                    border: `1px solid ${borderColor}`,
                    boxShadow: 'none',
                  }}
                >
                  <CardContent>
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'start',
                        justifyContent: 'space-between',
                        marginBottom: 12,
                      }}
                    >
                      <div>
                        <div
                          style={{
                            fontSize: 16,
                            fontWeight: 700,
                            color: textMain,
                            display: 'flex',
                            alignItems: 'center',
                            gap: 6,
                          }}
                        >
                          {row.key}
                          {modelOutput.topPick === row.key ? (
                            <span style={{ color: '#eab308' }}>★</span>
                          ) : null}
                        </div>
                        <div
                          style={{
                            fontSize: 12,
                            color: textSoft,
                            marginTop: 4,
                          }}
                        >
                          {row.name}
                          {modelOutput.topPick === row.key ? ' • Top Pick' : ''}
                        </div>
                      </div>

                      <Badge signal={row.signal}>{row.signal}</Badge>
                    </div>

                    <div
                      style={{
                        display: 'grid',
                        gap: 8,
                        fontSize: 14,
                        marginBottom: 12,
                      }}
                    >
                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                        }}
                      >
                        <span>Цена</span>
                        <span>${row.price}</span>
                      </div>
                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                        }}
                      >
                        <span>RSI</span>
                        <span>{row.rsi}</span>
                      </div>
                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                        }}
                      >
                        <span>MACD</span>
                        <span>{row.macd}</span>
                      </div>
                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                        }}
                      >
                        <span>Волатилност</span>
                        <span>{Math.round(row.vol * 100)}%</span>
                      </div>
                    </div>

                    <div style={{ marginBottom: 12 }}>
                      <div
                        style={{
                          marginBottom: 6,
                          display: 'flex',
                          justifyContent: 'space-between',
                          fontSize: 12,
                          color: textSoft,
                        }}
                      >
                        <span>AI Score</span>
                        <span>{(row.aiScore * 100).toFixed(0)}%</span>
                      </div>
                      <div
                        style={{
                          fontSize: 11,
                          color: textSoft,
                          marginBottom: 8,
                        }}
                      >
                        Комбинирана оценка на база RSI, MACD, волатилност и
                        sentiment
                      </div>
                      <Progress value={row.aiScore * 100} />
                    </div>

                    <div
                      style={{
                        background: pageBg,
                        borderRadius: 12,
                        padding: 12,
                        fontSize: 14,
                      }}
                    >
                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                        }}
                      >
                        <span>Базово тегло</span>
                        <span>{row.baseWeight}%</span>
                      </div>
                      <div
                        style={{
                          marginTop: 6,
                          display: 'flex',
                          justifyContent: 'space-between',
                          fontWeight: 700,
                          color: textMain,
                        }}
                      >
                        <span>Ново тегло</span>
                        <span>{row.finalWeight}%</span>
                      </div>
                      <div
                        style={{
                          marginTop: 6,
                          fontSize: 12,
                          color: textSoft,
                          textAlign: 'right',
                        }}
                      >
                        {row.baseWeight}% → {row.finalWeight}% (
                        {(row.finalWeight - row.baseWeight).toFixed(1)}%)
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Charts */}
        <div
          style={{
            display: 'grid',
            gap: 24,
            gridTemplateColumns: '1fr 1fr',
          }}
        >
          <Card>
            <CardHeader>
              <CardTitle>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <TrendingUp size={20} />
                  AI Portfolio vs Buy & Hold
                </div>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div style={{ height: 320 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={modelOutput.series}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="month" />
                    <YAxis />
                    <Tooltip />
                    <Legend />
                    <Line
                      type="monotone"
                      dataKey="ai"
                      name="AI Portfolio"
                      stroke="#2563eb"
                      strokeWidth={3}
                      dot={false}
                    />
                    <Line
                      type="monotone"
                      dataKey="hold"
                      name="Buy & Hold"
                      stroke="#dc2626"
                      strokeWidth={3}
                      dot={false}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <ShieldAlert size={20} />
                  Added Value на AI стратегията
                </div>
              </CardTitle>
              <p style={{ fontSize: 14, color: textSoft, marginTop: 10 }}>
                Положителните стойности показват превъзходство на AI
                стратегията.
              </p>
            </CardHeader>
            <CardContent>
              <div style={{ height: 320 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={modelOutput.series}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="month" />
                    <YAxis />
                    <Tooltip />
                    <Area
                      type="monotone"
                      dataKey="spread"
                      name="AI - Buy & Hold"
                      stroke="#16a34a"
                      fill="#86efac"
                      strokeWidth={3}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
