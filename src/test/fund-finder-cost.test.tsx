import { render, screen, fireEvent } from '@testing-library/react';
import { test, expect } from 'vitest';
import FundCostCalculator from '@/components/fund-finder/FundCostCalculator';
import FundExplorer from '@/components/fund-finder/FundExplorer';
import { allFunds, calculateWeightedAverage } from '@/data/cmaFundsData';

const fund = {
  ...allFunds[0],
  returns: { ...allFunds[0].returns, ytd: 0, year1: 12, year3: null, year5: -1 },
  fees: { ...allFunds[0].fees, savingsFeePercent: null },
};

test('weighted returns distinguish missing, zero and incomplete data for each period', () => {
  const second = { ...fund, returns: { ...fund.returns, ytd: 8, year3: 2, year5: 3 } };
  const result = calculateWeightedAverage([{fund, balance: 300}, {fund: second, balance: 100}]);
  expect(result).toEqual({totalBalance: 400, ytd: 2, year3: null, year5: 0});
});

test('cost mode opens on selection, labels periods correctly and preserves amounts when editing', () => {
  render(<FundExplorer funds={[fund]} costMode>
    {(funds) => <FundCostCalculator funds={funds}/>}
  </FundExplorer>);
  fireEvent.click(screen.getByRole('button', {name: /3 הראשונות/}));
  fireEvent.click(screen.getByRole('button', {name: 'להזנת סכומים'}));
  fireEvent.change(screen.getByLabelText('יתרה (₪)'), {target: {value: '100000'}});
  fireEvent.click(screen.getByRole('button', {name: 'חישוב עלות וממוצע משוקלל'}));
  expect(screen.getByText('חסר נתון דמי ניהול')).toBeVisible();
  expect(screen.getByText('מתחילת השנה', {selector: 'dt'}).nextElementSibling).toHaveTextContent('0.00%');
  expect(screen.getByText('ממוצע שנתי ל־3 שנים', {selector: 'dt'}).nextElementSibling).toHaveTextContent('אין נתון');
  fireEvent.click(screen.getByRole('button', {name: 'עריכת בחירת הקופות'}));
  fireEvent.click(screen.getByRole('button', {name: 'להזנת סכומים'}));
  expect(screen.getByLabelText('יתרה (₪)')).toHaveValue(100000);
  fireEvent.click(screen.getByRole('button', {name: 'איפוס נתוני החישוב'}));
  expect(screen.getByRole('group', {name: fund.name})).toBeVisible();
  expect(screen.getByLabelText('יתרה (₪)')).toHaveValue(null);
  expect(screen.queryByText('אומדן עלות שנתית')).toBeNull();
});
