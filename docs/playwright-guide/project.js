// What each file of the sample project is for. The notes point at a piece of text in the file; a test checks that it is still there.
export const FILES = [
{ path: 'playwright.config.ts', why: 'The control room. It says where the tests are, which browsers to use and how to start the app.', notes: [['fullyParallel: true', 'Tests run side by side, so each one must work alone and in any order.'], ['retries:', 'One retry on the build server, none on your laptop. A test that needs a retry still needs a fix.'], ['baseURL:', 'Tests can say goto(\'/login\'). To test another environment, you change one line.'], ["trace: 'on-first-retry'", 'Records every step when a test is retried, so you can replay the failure.'], ["dependencies: ['setup']", 'The setup project signs in first. The other tests wait for it.'], ['webServer:', 'Starts the app before the tests and stops it after them.']] },
{ path: 'tests/auth.setup.ts', why: 'Signs in once and saves the session, so the other tests don’t repeat the login.', notes: [['toBeVisible()', 'Wait for proof that the login worked before you save anything.'], ['storageState(', 'Writes the cookies to a file. The config gives that file to every test.']] },
{ path: 'tests/shop.spec.ts', why: 'The tests for the shop. Each one reads like a sentence and checks one thing.', notes: [['async ({ shopPage })', 'Ask for shopPage and it arrives ready to use, with the shop open. The fixture did that.'], ["toHaveText('1')", 'Tests hold the checks. Page classes hold the actions.'], ['page.route(', 'Fakes a server error. You can’t ask a real server to fail on demand.']] },
{ path: 'tests/login.spec.ts', why: 'Tests that must start signed out.', notes: [['test.use(', 'Drops the saved session for this file only.'], ["'wrong'", 'The interesting data is here in the test, where the reader needs it.']] },
{ path: 'tests/api.spec.ts', why: 'Checks the API directly, with no page. These are the fastest tests in the project.', notes: [['{ request }', 'Playwright’s own HTTP client. It uses the same session as the browser tests.'], ['toBe(401)', 'Check that the API refuses a visitor too. A hidden button is not protection.']] },
{ path: 'pages/LoginPage.ts', why: 'A page class. If the login form changes, you fix it here and not in every test.', notes: [["getByLabel('Email')", 'Locators are kept once, at the top. Nothing is searched for until a test uses them.'], ['async login(', 'One action in the user’s words. The three steps inside are details.']] },
{ path: 'pages/ShopPage.ts', why: 'The page class for the shop.', notes: [['.filter({ hasText: name })', 'Finds the row for one product, then the button inside that row.'], ['async addToCart(', 'Takes the product name, so one method works for every product.']] },
{ path: 'fixtures/test.ts', why: 'Hands ready-made page objects to the tests, so no test has to write new ShopPage(page).', notes: [['base.extend<Pages>', 'Adds loginPage and shopPage to Playwright’s own test function.'], ['await use(shop)', 'Lines before this run before the test. Lines after it would clean up.'], ['export { expect }', 'Tests import both from this file, so there is one place to extend later.']] },
{ path: 'data/users.ts', why: 'Test data that several tests share.', notes: [['process.env.BUYER_PASSWORD', 'Real passwords come from the environment and never go into Git.']] },
{ path: '.github/workflows/playwright.yml', why: 'Runs the tests on GitHub after every push.', notes: [['--with-deps chromium', 'Installs one browser and what it needs. Fewer browsers make a faster build.'], ['upload-artifact', 'Keeps the report, even when tests fail. That is when you need it.']] },
{ path: 'package.json', why: 'The project’s tools and its short commands.', notes: [['"test:ui"', 'npm run test:ui opens a window where you can run and watch each test.']] },
{ path: '.gitignore', why: 'Keeps reports, results and the saved session out of Git.', notes: [['.auth/', 'A saved session works like a password. Never commit it.']] },
{ path: 'app/server.mjs', why: 'A tiny shop to test, so that the project needs no other website. Your own project won’t have this folder.', notes: [["'/api/products'", 'The address that shop.spec.ts fakes and api.spec.ts calls.']] },
];
export const RUN = [
['playwright.config.ts', 'export default defineConfig', 'You type npx playwright test. Playwright reads the config first.'],
['playwright.config.ts', 'webServer:', 'It starts the app and waits until the address answers.'],
['tests/auth.setup.ts', "setup('sign in once'", 'The setup project runs first, because the others depend on it.'],
['tests/auth.setup.ts', 'storageState(', 'The signed-in session is saved to a file.'],
['playwright.config.ts', "storageState: '.auth/buyer.json'", 'Now the main tests start. Each gets a new, empty browser context with that session loaded.'],
['fixtures/test.ts', 'await shop.open()', 'A test asks for shopPage, so the fixture makes it and opens the shop.'],
['tests/shop.spec.ts', "addToCart('Green tea')", 'The test body runs.'],
['pages/ShopPage.ts', '.click()', 'The page class does the clicking.'],
['tests/shop.spec.ts', "toHaveText('1')", 'Back in the test, expect keeps checking until the count is 1.'],
['playwright.config.ts', 'reporter:', 'When all tests are done, Playwright stops the app and writes the report. Open it with npx playwright show-report.'],
];
