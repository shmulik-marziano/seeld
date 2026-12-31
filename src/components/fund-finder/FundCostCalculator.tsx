import { useState, useMemo } from 'react';
import type { Fund } from '@/types/fund';
import { calculateAnnualCost, calculateWeightedAverage } from '@/data/cmaFundsData';
import { companyLabels } from '@/types/fund';
import { Calculator, ChartNoAxesCombined, ReceiptText, RotateCcw } from 'lucide-react';
import styles from './FundCostCalculator.module.css';

// Cost calculator for the picked funds: every input has a visible label,
// results appear only after "חישוב", and a row with no figures says so
// instead of showing a zero cost.

interface FundCostCalculatorProps {
  funds: Fund[];
}

export default function FundCostCalculator({ funds }: FundCostCalculatorProps) {
  const [balances, setBalances] = useState<Record<string, number>>({});
  const [deposits, setDeposits] = useState<Record<string, number>>({});
  const [showResults, setShowResults] = useState(false);

  const costResults = useMemo(() => {
    if (!showResults) return [];
    return funds.map((fund) => {
      const balance = balances[fund.id] || 0;
      const deposit = deposits[fund.id] || 0;
      const annualCost = calculateAnnualCost(fund, balance, deposit);
      return { fund, balance, deposit, annualCost };
    });
  }, [funds, balances, deposits, showResults]);

  const weightedResult = useMemo(() => {
    if (!showResults) return null;
    const entries = funds
      .filter((f) => (balances[f.id] || 0) > 0)
      .map((f) => ({ fund: f, balance: balances[f.id] || 0 }));
    if (entries.length === 0) return null;
    return calculateWeightedAverage(entries);
  }, [funds, balances, showResults]);

  const formatCurrency = (v: number) =>
    new Intl.NumberFormat('he-IL', { style: 'currency', currency: 'ILS', maximumFractionDigits: 0 }).format(v);

  if (funds.length === 0) return null;

  const hasAnyInput = funds.some((f) => (balances[f.id] || 0) > 0 || (deposits[f.id] || 0) > 0);

  const reset = () => {
    setBalances({});
    setDeposits({});
    setShowResults(false);
  };

  const hasMissingCost = costResults.some(({ fund, balance, deposit }) =>
    (balance > 0 && (fund.fees.savingsFeePercent == null || fund.deepDrill.directExpenses == null))
    || (deposit > 0 && fund.fees.depositFeePercent == null)
  );

  return (
    <section className={styles.calculator} aria-labelledby="fund-cost-title">
      <div className={styles.intro}>
        <div>
          <h3 id="fund-cost-title">חישוב עלויות וממוצע משוקלל</h3>
          <p>הזינו יתרה והפקדה שנתית לכל קופה. העלות השנתית מחושבת לפי דמי הניהול שפורסמו.</p>
        </div>
        <span className={styles.art} aria-hidden="true" />
      </div>

      <div className={styles.content}>
        <div className={styles.funds}>
          {funds.map((fund, index) => (
            <div key={fund.id} className={styles.fund} role="group" aria-labelledby={`cost-name-${fund.id}`}>
              <div className={styles.name}>
                <span aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>
                <div>
                  <p id={`cost-name-${fund.id}`}>{fund.name}</p>
                  <small>{companyLabels[fund.company]}</small>
                </div>
              </div>
              <div className={styles.fields}>
                <label htmlFor={`cost-balance-${fund.id}`}>
                  יתרה (₪)
                  <input
                    id={`cost-balance-${fund.id}`}
                    type="number"
                    inputMode="decimal"
                    min={0}
                    value={balances[fund.id] || ''}
                    onChange={(e) => setBalances((prev) => ({ ...prev, [fund.id]: Number(e.target.value) }))}
                    dir="ltr"
                    placeholder="0"
                  />
                </label>
                <label htmlFor={`cost-deposit-${fund.id}`}>
                  הפקדה שנתית (₪)
                  <input
                    id={`cost-deposit-${fund.id}`}
                    type="number"
                    inputMode="decimal"
                    min={0}
                    value={deposits[fund.id] || ''}
                    onChange={(e) => setDeposits((prev) => ({ ...prev, [fund.id]: Number(e.target.value) }))}
                    dir="ltr"
                    placeholder="0"
                  />
                </label>
              </div>
            </div>
          ))}
        </div>

        <div className={styles.actions}>
          <button type="button" onClick={() => setShowResults(true)} className={styles.calculate}>
            <Calculator size={19} aria-hidden="true" />
            חישוב עלות וממוצע משוקלל
          </button>
          <button type="button" onClick={reset} className={styles.reset} aria-label="איפוס נתוני החישוב">
            <RotateCcw size={17} aria-hidden="true" />
            איפוס
          </button>
        </div>
        {showResults && !hasAnyInput && (
          <p className={styles.error} role="status">
            לא הוזנו יתרה או הפקדה. הזינו לפחות נתון אחד כדי לקבל תוצאה.
          </p>
        )}

        {showResults && hasAnyInput && costResults.length > 0 && (
          <div className={styles.results} role="status">
            <div className={styles.costs}>
              <h4><ReceiptText size={20} aria-hidden="true" />עלות שנתית צפויה</h4>
              <ul>
                {costResults.map(({ fund, balance, deposit, annualCost }) => (
                  <li key={fund.id}>
                    <span>{fund.name}</span>
                    {balance === 0 && deposit === 0 ? (
                      <small>לא הוזנו נתונים</small>
                    ) : (
                      <span dir="ltr">
                        <strong>{formatCurrency(annualCost)}</strong>
                        {balance > 0 && <small> ({((annualCost / balance) * 100).toFixed(2)}%)</small>}
                      </span>
                    )}
                  </li>
                ))}
              </ul>
              {hasMissingCost && (
                <p>האומדן חלקי. דמי ניהול או הוצאות ישירות שלא פורסמו אינם נכללים בחישוב.</p>
              )}
            </div>

            {weightedResult && (
              <div className={styles.weighted}>
                <h4><ChartNoAxesCombined size={20} aria-hidden="true" />ממוצע משוקלל לפי היתרות</h4>
                <div>
                  <p>סך היתרות <strong dir="ltr">{formatCurrency(weightedResult.totalBalance)}</strong></p>
                  <dl>
                    {[
                      { label: 'שנה', value: weightedResult.year1 },
                      { label: '24 חודשים', value: weightedResult.year2 },
                      { label: '3 שנים', value: weightedResult.year3 },
                      { label: '5 שנים', value: weightedResult.year5 },
                    ].map((cell) => (
                      <div key={cell.label}>
                        <dt>{cell.label}</dt>
                        <dd dir="ltr">{cell.value.toFixed(2)}%</dd>
                      </div>
                    ))}
                  </dl>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
