import { test, expect } from '@playwright/test';

// 11:11 Cafe சரியான Live Vercel URL
const FRONTEND_URL = 'https://11-11-cafe-seven.vercel.app';
const RENDER_API = 'https://happy-hour-backend-tzhy.onrender.com/api';

const workingReport = [];
const brokenReport = [];

function logAudit(page, feature, passed, detail = 'OK') {
  if (passed) {
    workingReport.push({
      Page: page,
      Feature: feature,
      Status: '✅ PASS (சரியாக வேலை செய்கிறது)',
    });
  } else {
    brokenReport.push({
      Page: page,
      Feature: feature,
      Status: '❌ FAIL (வேலை செய்யவில்லை)',
      Reason: detail,
    });
  }
}

test.describe('11:11 Cafe POS - Complete Page-by-Page Audit', () => {
  // 1. LOGIN PAGE TEST
  test('Page 1: Login Page Validation & Staff Login', async ({ page }) => {
    await page.route(`${RENDER_API}/dishes`, (route) =>
      route.fulfill({ status: 200, contentType: 'application/json', body: '[]' })
    );
    await page.route(`${RENDER_API}/sales`, (route) =>
      route.fulfill({ status: 200, contentType: 'application/json', body: '[]' })
    );
    await page.route(`${RENDER_API}/auth/owner-profile`, (route) =>
      route.fulfill({ status: 200, contentType: 'application/json', body: '{}' })
    );

    await page.goto(FRONTEND_URL, { waitUntil: 'domcontentloaded' });
    await page.evaluate(() => localStorage.clear());
    await page.reload({ waitUntil: 'domcontentloaded' });

    const idInput = page.locator('input[placeholder="Enter Counter ID"]');
    const passInput = page.locator('input[placeholder="Enter password"]');
    const loginBtn = page.locator('button:has-text("Log in to Billing Desk")');

    const formVisible = (await idInput.isVisible()) && (await passInput.isVisible());
    logAudit(
      '1. Login Page',
      'Login Form & Inputs Render',
      formVisible,
      'Counter ID அல்லது Password பாக்ஸ் தெரியவில்லை'
    );
    expect(formVisible).toBeTruthy();

    await page.route(`${RENDER_API}/auth/login`, (route) =>
      route.fulfill({
        status: 401,
        contentType: 'application/json',
        body: JSON.stringify({
          success: false,
          message: 'Incorrect Counter ID or Password!',
        }),
      })
    );

    await idInput.fill('cafecounter');
    await passInput.fill('wrongpass');
    await loginBtn.click();

    const errorText = page.locator('.error-text');
    await errorText.waitFor({ state: 'visible', timeout: 5000 }).catch(() => {});
    logAudit(
      '1. Login Page',
      'Wrong Password Error Message',
      await errorText.isVisible(),
      'தவறான பாஸ்வேர்டுக்கு Error மெசேஜ் வரவில்லை'
    );

    await page.unroute(`${RENDER_API}/auth/login`);
    await page.route(`${RENDER_API}/auth/login`, (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ success: true }),
      })
    );

    await idInput.fill('cafecounter');
    await passInput.fill('Cafe@counter26');
    await loginBtn.click();

    const billingHeading = page.locator('text=CURRENT ORDER');
    await billingHeading.waitFor({ state: 'visible', timeout: 5000 }).catch(() => {});
    const loggedIn = await billingHeading.isVisible();
    logAudit(
      '1. Login Page',
      'Valid Login -> Billing Page Redirect',
      loggedIn,
      'சரியான பாஸ்வேர்ட் கொடுத்தும் Billing பக்கம் திறக்கவில்லை'
    );
    expect(loggedIn).toBeTruthy();
  });

  // 2. BILLING PAGE TEST
  test('Page 2: Billing Page (Cart, Takeaway +₹5/item & Save Bill)', async ({
    page,
  }) => {
    await page.addInitScript(() =>
      localStorage.setItem('happyHomeStaffAuth', 'true')
    );

    await page.route(`${RENDER_API}/dishes`, (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify([
          { _id: 'd1', name: 'Paneer Tikka', rate: 120, category: 'Snacks', inStock: true },
          { _id: 'd2', name: 'Cold Coffee', rate: 80, category: 'Beverages', inStock: true },
        ]),
      })
    );
    await page.route(`${RENDER_API}/sales`, (route) => {
      if (route.request().method() === 'POST') {
        const body = route.request().postDataJSON();
        return route.fulfill({
          status: 201,
          contentType: 'application/json',
          body: JSON.stringify({ ...body, _id: 's1' }),
        });
      }
      return route.fulfill({ status: 200, contentType: 'application/json', body: '[]' });
    });
    await page.route('**/api/expenses**', (route) => {
      if (route.request().method() === 'POST') {
        const b = route.request().postDataJSON();
        return route.fulfill({
          status: 201,
          contentType: 'application/json',
          body: JSON.stringify({ ...b, _id: 'exp_101' }),
        });
      }
      return route.fulfill({ status: 200, contentType: 'application/json', body: '[]' });
    });
    await page.route(`${RENDER_API}/auth/owner-profile`, (route) =>
      route.fulfill({ status: 200, contentType: 'application/json', body: '{}' })
    );

    await page.goto(FRONTEND_URL, { waitUntil: 'domcontentloaded' });

    const paneerBtn = page.locator('button.dish-card:has-text("Paneer Tikka")');
    await paneerBtn.waitFor({ state: 'visible', timeout: 5000 });
    await paneerBtn.click();

    const totalsBox = page.locator('.totals-box');
    const diningOk = (await totalsBox.innerText()).includes('120.00');
    logAudit(
      '2. Billing Page',
      'Add Dish & Dining Total (₹120)',
      diningOk,
      'Dining தொகை சரியாக கணக்கிடப்படவில்லை'
    );

    const takeawayBtn = page.locator('button:has-text("Takeaway"), button:has-text("Take Home")').first();
    await takeawayBtn.click();
    const totalsText = await totalsBox.innerText();
    const takeawayOk = totalsText.includes('125.00') || totalsText.includes('135.00');
    logAudit(
      '2. Billing Page',
      'Takeaway Packing Fee Calculation',
      takeawayOk,
      'Takeaway பேக்கிங் கட்டணம் சரியாக சேரவில்லை'
    );

    await page.locator('button:has-text("Save & Print 2 Bills")').click();
    await page.waitForTimeout(400);
    const modalOpen = await page.locator('.modal-backdrop').isVisible();
    logAudit(
      '2. Billing Page',
      'Save Bill & Open Dual Receipt',
      modalOpen,
      'பில் சேவ் ஆனதும் ரசீது பாப்-அப் திறக்கவில்லை'
    );
    if (modalOpen) {
      await page.keyboard.press('Escape');
    }
  });

  // 3. DISHES PAGE TEST
  test('Page 3: Dishes Page (Add / Edit / Delete Dish)', async ({ page }) => {
    await page.addInitScript(() =>
      localStorage.setItem('happyHomeStaffAuth', 'true')
    );

    await page.route(`${RENDER_API}/auth/verify-role`, (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ success: true }),
      })
    );
    await page.route(`${RENDER_API}/auth/owner-profile`, (route) =>
      route.fulfill({ status: 200, contentType: 'application/json', body: '{}' })
    );
    await page.route(`${RENDER_API}/sales`, (route) =>
      route.fulfill({ status: 200, contentType: 'application/json', body: '[]' })
    );
    await page.route(`${RENDER_API}/dishes**`, (route) => {
      const m = route.request().method();
      if (m === 'GET') {
        return route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify([
            { _id: 'dish_1', name: 'Samosa', rate: 25, category: 'Snacks', inStock: true },
          ]),
        });
      }
      if (m === 'POST') {
        const d = route.request().postDataJSON();
        return route.fulfill({
          status: 201,
          contentType: 'application/json',
          body: JSON.stringify({ ...d, _id: 'dish_2' }),
        });
      }
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ success: true }),
      });
    });

    await page.goto(FRONTEND_URL, { waitUntil: 'domcontentloaded' });
    await page.locator('button:has-text("Add Dishes")').first().click();
    await page.locator('.modal-box input[type="password"]').fill('Cafe@menu26');
    await page.locator('.modal-box button:has-text("Unlock")').click();

    const addHeading = page.locator('text=Add New Dish to Menu');
    await addHeading.waitFor({ state: 'visible', timeout: 5000 }).catch(() => {});
    logAudit(
      '3. Dishes Page',
      'Menu Password Unlock',
      await addHeading.isVisible(),
      'Dishes பக்கம் திறக்கவில்லை'
    );

    await page.locator('input[placeholder*="Dish Name"]').fill('Masala Tea');
    await page.locator('input[placeholder*="Rate"]').fill('20');
    await page.locator('button:has-text("+ Add")').click();
    await page.waitForTimeout(400);
    logAudit(
      '3. Dishes Page',
      'Add New Dish (+ Add)',
      await page.locator('text=Masala Tea').isVisible(),
      'புதிய டிஷ் சேர்க்க முடியவில்லை'
    );

    page.once('dialog', (dialog) => dialog.accept());
    await page.locator('button[title="Delete Dish"]').first().click();
    await page.waitForTimeout(400);
    logAudit(
      '3. Dishes Page',
      'Delete Dish Button',
      !(await page.locator('text=Samosa').isVisible()),
      'Delete பட்டன் வேலை செய்யவில்லை'
    );
  });

  // 4. HISTORY PAGE TEST
  test('Page 4: History Page & Excel (.csv) Download', async ({ page }) => {
    await page.addInitScript(() =>
      localStorage.setItem('happyHomeStaffAuth', 'true')
    );
    const todayISO = new Date().toLocaleDateString('en-CA', {
      timeZone: 'Asia/Kolkata',
    });

    await page.route(`${RENDER_API}/auth/**`, (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ success: true }),
      })
    );
    await page.route(`${RENDER_API}/dishes`, (route) =>
      route.fulfill({ status: 200, contentType: 'application/json', body: '[]' })
    );
    await page.route(`${RENDER_API}/sales`, (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify([
          {
            _id: 's1',
            billNumber: 1,
            isoDate: todayISO,
            date: '22 Dec 2026',
            time: '14:00',
            customer: 'Walk-in',
            orderType: 'Dining',
            payment: 'Cash',
            items: [{ name: 'Samosa', qty: 2, rate: 25 }],
            total: 50,
          },
        ]),
      })
    );

    await page.goto(FRONTEND_URL, { waitUntil: 'domcontentloaded' });
    await page.locator('button:has-text("History of Sale")').first().click();
    await page.locator('.modal-box input[type="password"]').fill('Cafe@owner99');
    await page.locator('.modal-box button:has-text("Unlock")').click();

    const historyTitle = page.locator('text=Sales Analytics Dashboard');
    await historyTitle.waitFor({ state: 'visible', timeout: 5000 }).catch(() => {});
    logAudit(
      '4. History Page',
      'Owner Unlock & Sales Table',
      await historyTitle.isVisible(),
      'History பக்கம் திறக்கவில்லை'
    );

    const downloadPromise = page
      .waitForEvent('download', { timeout: 4000 })
      .catch(() => null);
    await page.locator('button:has-text("Download")').click();
    const download = await downloadPromise;
    logAudit(
      '4. History Page',
      'Excel (.csv) Download',
      Boolean(download),
      'Excel ஃபைல் டவுன்லோட் ஆகவில்லை'
    );
  });

  // 5. DAILY EXPENSE POPUP + PROFIT & LOSS DASHBOARD TEST
  test('Page 5: Daily Expense Popup & Owner P&L Dashboard', async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem('happyHomeStaffAuth', 'true');
      localStorage.removeItem('happyHourExpensesCache');
    });

    await page.route(`${RENDER_API}/auth/**`, (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ success: true }),
      })
    );
    await page.route(`${RENDER_API}/dishes`, (route) =>
      route.fulfill({ status: 200, contentType: 'application/json', body: '[]' })
    );
    await page.route(`${RENDER_API}/sales`, (route) =>
      route.fulfill({ status: 200, contentType: 'application/json', body: '[]' })
    );
    await page.route('**/api/expenses**', (route) => {
      if (route.request().method() === 'POST') {
        const b = route.request().postDataJSON();
        return route.fulfill({
          status: 201,
          contentType: 'application/json',
          body: JSON.stringify({ ...b, _id: 'exp_999' }),
        });
      }
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify([
          {
            _id: 'exp_999',
            item: 'Cooking Gas',
            qty: '1',
            amount: 850,
            isoDate: new Date().toLocaleDateString('en-CA', {
              timeZone: 'Asia/Kolkata',
            }),
          },
        ]),
      });
    });

    await page.goto(FRONTEND_URL, { waitUntil: 'domcontentloaded' });

    await page.locator('button:has-text("Expenses")').first().click();
    const itemBox = page.locator('input[placeholder*="Item"]');
    await itemBox.waitFor({ state: 'visible', timeout: 5000 });
    await itemBox.fill('Cooking Gas');
    await page.locator('input[placeholder*="Price"]').fill('850');
    await page.locator('form button[type="submit"]').click();
    await page.waitForTimeout(300);

    await page.mouse.click(10, 10);
    await page.waitForTimeout(200);

    await page.locator('button:has-text("Profit & Loss")').first().click();
    await page.locator('.modal-box input[type="password"]').fill('Cafe@owner99');
    await page.locator('.modal-box button:has-text("Unlock")').click();

    const pnlTitle = page.locator('text=Owner Profit & Loss Dashboard');
    await pnlTitle.waitFor({ state: 'visible', timeout: 5000 });
    const tableRow = page.locator('table.sales-table td:has-text("Cooking Gas")');
    await tableRow.waitFor({ state: 'visible', timeout: 5000 });

    const inTable = await tableRow.isVisible();
    const inReceipt = await page
      .locator('.pnl-receipt-card:has-text("850.00")')
      .isVisible();

    logAudit(
      '5. Profit & Loss Page',
      'Daily Expense Sync & P&L Dashboard',
      inTable && inReceipt,
      'செலவு P&L அட்டவணை அல்லது ரசீதில் அப்டேட் ஆகவில்லை'
    );
    expect(inTable && inReceipt).toBeTruthy();
  });

  // 6. ADMIN PAGE TEST
  test('Page 6: Admin Control Panel', async ({ page }) => {
    await page.addInitScript(() =>
      localStorage.setItem('happyHomeStaffAuth', 'true')
    );

    await page.route(`${RENDER_API}/auth/verify-role`, (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ success: true }),
      })
    );
    await page.route(`${RENDER_API}/auth/owner-profile`, (route) =>
      route.fulfill({ status: 200, contentType: 'application/json', body: '{}' })
    );
    await page.route(`${RENDER_API}/auth/settings`, (route) => {
      if (route.request().method() === 'GET') {
        return route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            ownerName: 'Admin',
            ownerEmail: 'owner@test.com',
            ownerPhone: '9876543210',
            staffId: 'cafecounter',
            staffPassword: 'Cafe@counter26',
            menuPassword: 'Cafe@menu26',
            ownerPassword: 'Cafe@owner99',
          }),
        });
      }
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ success: true }),
      });
    });
    await page.route(`${RENDER_API}/dishes`, (route) =>
      route.fulfill({ status: 200, contentType: 'application/json', body: '[]' })
    );
    await page.route(`${RENDER_API}/sales`, (route) =>
      route.fulfill({ status: 200, contentType: 'application/json', body: '[]' })
    );

    await page.goto(FRONTEND_URL, { waitUntil: 'domcontentloaded' });

    const adminBtn = page.locator('button.owner-avatar-btn').first();
    await adminBtn.waitFor({ state: 'visible', timeout: 5000 });
    await adminBtn.click();

    await page.locator('.modal-box input[type="password"]').fill('Cafe@owner99');
    await page.locator('.modal-box button:has-text("Unlock")').click();

    const adminTitle = page.locator('text=Owner Admin Control Panel');
    await adminTitle.waitFor({ state: 'visible', timeout: 5000 });
    const unlocked = await adminTitle.isVisible();
    logAudit(
      '6. Admin Page',
      'Admin Panel Unlock & Load',
      unlocked,
      'Admin பக்கம் திறக்கவில்லை'
    );

    await page
      .locator('button:has-text("Save Admin Profile & Passwords")')
      .click();
    const savedBanner = page.locator('text=/Saved Successfully/i');
    await savedBanner.waitFor({ state: 'visible', timeout: 5000 });
    const saved = await savedBanner.isVisible();
    logAudit(
      '6. Admin Page',
      'Save Profile & 3 Page Passwords',
      saved,
      'சேவ் ஆனதற்கான மெசேஜ் வரவில்லை'
    );
    expect(unlocked && saved).toBeTruthy();
  });

  // FINAL SEPARATE TABLES
  test.afterAll(() => {
    console.log(
      '\n======================================================================'
    );
    console.log('✅ CORRECT-AA WORK AAGURA PAGES & FEATURES (WORKING)');
    console.log(
      '======================================================================'
    );
    console.table(workingReport);

    console.log(
      '\n======================================================================'
    );
    console.log('❌ SARI ILLATHA / WORK AAGATHA PAGES & FEATURES (NEEDS FIX)');
    console.log(
      '======================================================================'
    );
    if (brokenReport.length > 0) {
      console.table(brokenReport);
    } else {
      console.log('எல்லா 6 பக்கங்களும் 100% சரியாக வேலை செய்கின்றன!');
    }
  });
});