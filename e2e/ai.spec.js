import { test, expect } from './fixtures.js'
import { seedGoal, seedMilestone, sharedApi } from './helpers.js'

test('AI proposals can be planned, selectively accepted and broken down', async ({ page }) => {
  const api = await sharedApi()
  let goal
  let milestone
  try {
    goal = await seedGoal(api, {
      title: 'E2E AI Goal',
      description: 'Train for a half marathon this year.',
    })
    milestone = await seedMilestone(api, goal.id, {
      title: 'E2E AI Milestone',
      description: 'A checkpoint for the AI smoke test.',
    })
  } finally {
    await api.dispose()
  }

  await page.goto('/ai')
  await expect(page.locator('.ai-page h1')).toHaveText('AI Assistant')
  const goalSelect = page.locator('#ai-goal')
  await expect(goalSelect.locator(`option[value="${goal.id}"]`)).toBeAttached()
  await goalSelect.selectOption(String(goal.id))

  await page.getByRole('button', { name: 'Get suggestions' }).click()
  await expect(page.locator('#results-heading')).toBeVisible()
  await expect(page.locator('.proposal')).toHaveCount(4)
  await expect(
    page.locator('.proposal').filter({ hasText: 'Run a 5 km under 30 minutes' }),
  ).toBeVisible()
  await expect(
    page.locator('.proposal').filter({ hasText: 'Strength training twice a week' }),
  ).toBeVisible()

  const uncheckProposal = page.locator('.proposal').filter({ hasText: 'Complete 10 books' })
  const uncheckBox = uncheckProposal.locator('input[type="checkbox"]')
  await expect(uncheckBox).toBeChecked()
  await uncheckBox.uncheck()
  await expect(page.getByRole('button', { name: 'Accept selected (3)' })).toBeVisible()
  await page.getByRole('button', { name: 'Accept selected (3)' }).click()
  await expect(page.getByText('3 proposals accepted and saved.')).toBeVisible()
  await expect(page.locator('.proposal.accepted')).toHaveCount(3)

  await page.getByRole('link', { name: 'Open goal' }).click()
  await expect(page).toHaveURL(new RegExp(`/goals/${goal.id}$`))
  await expect(page.locator('.goal-detail-page h1')).toHaveText('E2E AI Goal')
  await expect(
    page.locator('.milestone-item').filter({ hasText: 'Run a 5 km under 30 minutes' }),
  ).toBeVisible()
  await expect(
    page.locator('.milestone-item').filter({ hasText: 'Complete 10 books' }),
  ).toHaveCount(0)
  await expect(
    page.locator('.goal-habit-row').filter({ hasText: 'Strength training twice a week' }),
  ).toBeVisible()

  await page.locator('.sidebar a.nav-item').filter({ hasText: 'AI Assistant' }).click()
  await expect(page.locator('.ai-page h1')).toHaveText('AI Assistant')
  await expect(goalSelect.locator(`option[value="${goal.id}"]`)).toBeAttached()
  await goalSelect.selectOption(String(goal.id))

  const breakdownKind = page.locator('.ai-kind').filter({ hasText: 'Break down a milestone' })
  await breakdownKind.click()
  await expect(breakdownKind).toHaveAttribute('aria-checked', 'true')
  const milestoneSelect = page.locator('#ai-milestone')
  await expect(milestoneSelect.locator(`option[value="${milestone.id}"]`)).toBeAttached()
  await milestoneSelect.selectOption(String(milestone.id))

  await page.getByRole('button', { name: 'Get suggestions' }).click()
  await expect(page.locator('#results-heading')).toBeVisible()
  await expect(page.getByText('Milestone: E2E AI Milestone')).toBeVisible()
  await expect(page.locator('.proposal')).toHaveCount(3)
  await expect(
    page.locator('.proposal').filter({ hasText: 'Book a gait analysis' }),
  ).toBeVisible()
  await expect(page.locator('.proposal').filter({ hasText: 'Evening stretch' })).toBeVisible()

  await page.getByRole('button', { name: 'Reject all' }).click()
  await expect(page.locator('#results-heading')).toHaveCount(0)
})
