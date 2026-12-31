import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import FundExplorer from '@/components/fund-finder/FundExplorer';
import FundCard from '@/components/fund-finder/FundCard';
import FundCompareChart from '@/components/fund-finder/FundCompareChart';
import FundCostCalculator from '@/components/fund-finder/FundCostCalculator';
import { useCmaFunds, useCmaSyncStatus, formatPeriod } from '@/hooks/useCmaFunds';
import { allFunds, cmaLastUpdate } from '@/data/cmaFundsData';
import { Checkbox } from '@/components/ui/checkbox';
import { BrandIcon } from '@/components/brand/BrandIcon';
import { SdBand } from '@/components/sd/primitives';
import { PubClose } from '@/components/sd/pub';
import { BODY, GREEN, MUTED } from '@/lib/brand';
import '@/components/sd/sd.css';

import '@/plan/plan.css';
import './FundFinder.css';

// The offline snapshot has derived YTD values and ambiguous zeroes. Permit
// cost walkthroughs only; never rank these rows using unverified performance.
const exampleFunds = allFunds.map(fund => ({
  ...fund,
  returns: { month: null, ytd: null, year1: null, year2: null, year3: null, year5: null },
}));

const FundFinder = () => {
  const [params] = useSearchParams();
  const costMode = params.get('tool') === 'cost';
  const { data: liveFunds, isPlaceholderData, isLoading, isError } = useCmaFunds();
  const { data: syncStatus } = useCmaSyncStatus();
  const fundsLoading = isLoading || isPlaceholderData;
  const isLive = !fundsLoading && !isError && !!liveFunds?.length;
  const lastUpdate = isLive
    ? formatPeriod(syncStatus?.latestPeriod || Math.max(...liveFunds.map(f => Number(f.lastUpdate))))
    : cmaLastUpdate;
  const [showMonthly, setShowMonthly] = useState(false);
  const [showDeepDrill, setShowDeepDrill] = useState(false);
  const [showChart, setShowChart] = useState(true);
  const [showCostCalc, setShowCostCalc] = useState(false);
  const [printRecipient, setPrintRecipient] = useState('');
  const handlePrint = () => window.print();

  const toolbarToggles = [
    { id: 'toggle-monthly', label: 'תשואות חודשיות', checked: showMonthly, onChange: setShowMonthly },
    { id: 'toggle-deep', label: 'חקירה לעומק', checked: showDeepDrill, onChange: setShowDeepDrill },
    { id: 'toggle-chart', label: 'גרף השוואה', checked: showChart, onChange: setShowChart },
    { id: 'toggle-cost', label: 'חישוב עלויות', checked: showCostCalc, onChange: setShowCostCalc },
  ];

  return (
    <div className="sd sp-root min-h-screen" dir="rtl">
      <Header />

      <main id="main">
        <div className="sp sp-wrap ff" data-tone={costMode ? "sky" : "mint"}>
          <nav className="ff-nav no-print" aria-label="כלים לקופות">
            <Link to="/seeld-tools"><ArrowRight size={18} aria-hidden />למרכז הכלים</Link>
            <Link to={costMode ? '/fund-finder' : '/fund-finder?tool=cost'}>
              {costMode ? 'לאיתור קופות' : 'לחישוב עלויות'}
            </Link>
          </nav>
          <div className="ff-intro">
            <div>
              <h1>{costMode ? 'חישוב עלויות בקופות' : 'איתור והשוואת קופות'}</h1>
              <p>{costMode
                ? 'בחרו קופה אחת או יותר. בשלב הבא הזינו יתרות והפקדות כדי לאמוד את העלות השנתית בשקלים.'
                : 'בחרו סוג מוצר וחפשו לפי שם או מספר קופה. אפשר להשוות עד שמונה קופות לפי תשואות ודמי ניהול.'}</p>
            </div>
            <img width="481" height="336" src="/art/tools/funds.webp" alt="" />
          </div>
          <p className="ff-status" role="status">
            {fundsLoading ? 'טוענים את המאגר. בינתיים מוצגים נתונים להמחשה בלבד' : isLive
              ? <>רשות שוק ההון · קופות במאגר: <bdi>{liveFunds.length.toLocaleString('en-US')}</bdi></>
              : 'המאגר לא זמין כרגע. העלויות להמחשה בלבד והתשואות אינן מוצגות'} · {lastUpdate}
          </p>
          <FundExplorer key={isLive ? 'live' : 'example'} funds={isLive ? liveFunds : exampleFunds} loading={fundsLoading} costMode={costMode}>
              {(selected, remove) =>
                selected.length > 0 ? (
                  <div className="space-y-8">
                    {!isLive && <p role="note">הנתונים להמחשה בלבד · {cmaLastUpdate}. לא מוצגות תשואות ללא חיבור למאגר.</p>}
                    {(costMode || showCostCalc) && <FundCostCalculator funds={selected} />}
                    <div className="dna-concept flex flex-wrap items-center gap-x-6 gap-y-3 !py-4">
                      {toolbarToggles.filter(t => !(costMode && t.id === 'toggle-cost') && (isLive || !['toggle-monthly', 'toggle-chart'].includes(t.id))).map((t) => (
                        <div key={t.id} className="flex items-center gap-2">
                          <Checkbox
                            id={t.id}
                            checked={t.checked}
                            onCheckedChange={(c) => t.onChange(!!c)}
                            className="h-5 w-5 border-[#203957] data-[state=checked]:bg-[#203957] data-[state=checked]:border-[#203957]"
                          />
                          <label htmlFor={t.id} className="cursor-pointer text-[15px]" style={{ color: BODY }}>
                            {t.label}
                          </label>
                        </div>
                      ))}

                      <div className="ms-auto flex flex-wrap items-end gap-3">
                        <div>
                          <label htmlFor="print-recipient" className="block text-[14px] font-bold mb-1" style={{ color: GREEN }}>
                            נמען להדפסה
                          </label>
                          <input
                            id="print-recipient"
                            value={printRecipient}
                            onChange={(e) => setPrintRecipient(e.target.value)}
                            className="field w-48 !min-h-[44px] !py-2"
                            autoComplete="off"
                          />
                        </div>
                        <button type="button" onClick={handlePrint} className="btn-secondary !min-h-[44px] !py-2">
                          <BrandIcon name="document" size={18} />
                          הדפסה
                        </button>
                      </div>
                    </div>
                    {printRecipient && (
                      <p className="hidden print:block text-[16px]" style={{ color: GREEN }}>
                        השוואה עבור: {printRecipient}
                      </p>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
                      {selected.map((fund) => (
                        <FundCard
                          key={fund.id + String(showMonthly) + String(showDeepDrill)}
                          fund={fund}
                          onRemove={remove}
                          showMonthly={showMonthly}
                          showDeepDrill={showDeepDrill}
                        />
                      ))}
                    </div>

                    {isLive && showChart && selected.length > 1 && <FundCompareChart funds={selected} />}
                  </div>
                ) : null
              }
          </FundExplorer>
        </div>

        {/* Disclaimer */}
        <SdBand tone="cream" id="disclaimer" className="!py-10 sm:!py-14">
          <div className="sd-wrap">
            <div className="dna-callout max-w-3xl text-[15px]">
              <p className="font-bold mb-1" style={{ color: GREEN }}>הבהרה חשובה</p>
              <p>
                הנתונים המוצגים מבוססים על מידע ממקורות ציבוריים של רשות שוק ההון, ביטוח וחיסכון
                (גמלנט, ביטוחנט, פנסיהנט) ומיועדים להשוואה כללית בלבד. תשואות עבר אינן מעידות על
                תשואות עתידיות. העלות מבוססת על השיעורים שפורסמו ואינה משקפת בהכרח את דמי הניהול האישיים שלכם.
                לפני קבלת החלטות פיננסיות, מומלץ להתייעץ עם יועץ פנסיוני או פיננסי מוסמך.
              </p>
              <p className="mt-2" style={{ color: MUTED }}>
                מקור הנתונים: רשות שוק ההון, ביטוח וחיסכון, משרד האוצר. הנתונים מתעדכנים בהתאם לפרסום הרשמי.
              </p>
            </div>
          </div>
        </SdBand>

        <PubClose
          title="מצאתם קופה מעניינת?"
          text="לפני שמניידים, כדאי לבדוק דמי ניהול, כיסויים ורצף זכויות. אפיון צרכים מסדר את ההשוואה מול התיק הקיים שלכם."
          art="10-financial-planning"
        />
      </main>

      <Footer />
    </div>
  );
};

export default FundFinder;
