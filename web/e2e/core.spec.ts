import { randomUUID } from "node:crypto";
import { expect, test, type Page } from "@playwright/test";

// One throwaway password for each run. The suite starts from `pnpm db:reset`, so no account exists before the run.
const runPassword = randomUUID();

test.describe.configure({ mode: "serial" });

async function devLogin(page: Page, email: string) {
  await page.getByRole("textbox", { name: "メールアドレス" }).fill(email);
  await page.getByLabel("パスワード").fill(runPassword);
  await page.getByRole("button", { name: "ログイン / 新規登録" }).click();
}

test("a viewer watches free episodes, logs in at the paywall, and unlocks an episode", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveURL(/\/ja$/);
  await expect(page.getByRole("heading", { name: /人気ランキング/ })).toBeVisible();
  // The billboard shows the best-selling series that has a still (catches broken cover or sales queries).
  await expect(page.locator('section img[src*="%2Fmedia%2F"], section img[src*="/media/"]').first()).toBeVisible();

  await page.goto("/ja/s/kissaten-tantei/1");
  await expect(page.locator('section[data-ep="1"] video')).toBeAttached();

  // Episode 3 is not free: the paywall shows in the feed, and the browser gets no video URL.
  await page.goto("/ja/s/kissaten-tantei/3");
  const ep3 = page.locator('section[data-ep="3"]');
  await expect(ep3.locator("video")).toHaveCount(0);
  await ep3.getByRole("link", { name: "ログインして続きを観る" }).click();

  await devLogin(page, `viewer-${Date.now()}@tsuzuki.test`);
  await expect(page).toHaveURL(/\/ja\/s\/kissaten-tantei\/3$/);

  // The paywall offers 全話まとめ買い first; this viewer buys one episode.
  await expect(page.locator('section[data-ep="3"]').getByRole("button", { name: /全話まとめ買い/ })).toBeVisible();
  await page.locator('section[data-ep="3"]').getByRole("button", { name: /この話を観る/ }).click();
  await expect(page.locator('section[data-ep="3"] video')).toBeAttached();

  await page.goto("/ja/me");
  const row = page.getByRole("listitem").filter({ hasText: "喫茶店探偵" });
  await expect(row.getByText("第3話", { exact: true })).toBeVisible();
});

test("a fan backs a series and can cancel before the deadline", async ({ page }) => {
  await page.goto("/ja/s/yuigon-joko/back");
  await devLogin(page, `fan-${Date.now()}@tsuzuki.test`);
  await expect(page).toHaveURL(/\/ja\/s\/yuigon-joko\/back$/);

  await page.getByRole("button", { name: "¥3,000で応援する" }).click();
  await expect(page.getByText("応援ありがとうございます！")).toBeVisible();
  await expect(page.getByText("締切日に決済予定")).toBeVisible();

  await page.getByRole("button", { name: "応援を取り消す" }).click();
  await expect(page.getByRole("button", { name: "¥3,000で応援する" })).toBeVisible();
});

test("an admin closes a funded campaign; backers are charged and the record grows", async ({ page }) => {
  await page.goto("/ja/login?next=/ja/admin");
  await devLogin(page, "dev@tsuzuki.test");
  await expect(page.getByRole("heading", { name: "Admin" })).toBeVisible();

  const row = page.getByRole("row", { name: /終電のあとで/ });
  await row.getByRole("button", { name: "Close campaign now" }).click();
  await expect(row.getByText("production")).toBeVisible();

  await page.getByRole("button", { name: "Send pending records now" }).click();
  await page.goto("/ja/record/shuden-no-atode");
  await expect(page.getByText("目標達成", { exact: true }).first()).toBeVisible();
});
