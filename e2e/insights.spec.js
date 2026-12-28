import { test, expect } from './fixtures.js'
import {
  apiPut,
  getToday,
  seedGoal,
  seedHabit,
  seedJournal,
  seedMilestone,
  seedTask,
  sharedApi,
} from './helpers.js'

test('insights shows summary, trend, heatmap, habits, streaks, goals and ranges', async ({ page }) => {
  const api = await sharedApi()
  let goal
  let habit
  try {
    const today = await getToday(api)
    const day = today.diaryDay
    const year = Number(day.slice(0, 4))

    goal = await seedGoal(api, {
      title: 'E2E Insights Goal',
      description: 'Goal used to verify the insights page.',
      year,
    })
    const milestone = await seedMilestone(api, goal.id, {
      title: 'E2E Insights Milestone',
      dueDate: day,
    })
    await seedTask(api, goal.id, {
      title: 'E2E Insights Task',
      dueDate: day,
      milestoneId: milestone.id,
    })
    habit = await seedHabit(api, {
      title: 'E2E Insights Habit',
      goalId: goal.id,
      months: [{ description: 'Insights habit plan.' }],
    })
    await apiPut(
      api,
      `/v1/check-ins/${habit.id}/${day}`,
      { status: 'done' },
      'check in insights habit',
    )
    await seedJournal(api, day, 'Insights journal reflection for today.')
  } finally {
    await api.dispose()
  }

  await page.goto('/insights')
  await expect(page.locator('.insights-page h1')).toHaveText('Insights')

  await expect(page.locator('.summary-grid .stat-card')).toHaveCount(4)
  await expect(page.locator('.summary-grid')).toContainText('Completion rate')
  await expect(page.locator('.summary-grid')).toContainText('Active habits')
  await expect(page.locator('.summary-grid')).toContainText('Journal entries')

  const trendSection = page.locator('section[aria-labelledby="insights-trend-heading"]')
  await expect(trendSection).toBeVisible()
  await expect(trendSection.locator('.trend-col')).toHaveCount(30)

  const heatmapSection = page.locator('section[aria-labelledby="insights-heatmap-heading"]')
  await expect(heatmapSection).toBeVisible()
  const heatmapCells = heatmapSection.locator('.heatmap-grid .heat-cell')
  await expect(heatmapCells).toHaveCount(30)

  const habitRow = page.locator('.insight-habit').filter({ hasText: 'E2E Insights Habit' })
  await expect(habitRow).toBeVisible()
  await expect(habitRow).toContainText('E2E Insights Goal')
  await expect(habitRow).toContainText('1 done')

  const streakRow = page.locator('.insight-streak-row').filter({ hasText: 'E2E Insights Habit' })
  await expect(streakRow).toBeVisible()
  await expect(streakRow).toContainText('day streak')

  const goalRow = page.locator('.goal-health-row').filter({ hasText: 'E2E Insights Goal' })
  await expect(goalRow).toBeVisible()
  await expect(goalRow).toContainText('Milestones 0/1')
  await expect(goalRow).toContainText('Tasks 0/1')

  const weekSection = page.locator('section[aria-labelledby="insights-week-heading"]')
  await expect(weekSection).toBeVisible()
  await expect(weekSection).toContainText('Completion rate')

  const rangeSwitch = async (label, query) => {
    await Promise.all([
      page.waitForResponse(
        (res) => res.url().includes(`/v1/insights?range=${query}`) && res.ok(),
      ),
      page.getByRole('button', { name: label }).click(),
    ])
  }

  await rangeSwitch('90 days', '90d')
  await expect(heatmapCells).toHaveCount(90)
  await rangeSwitch('12 months', '12m')
  await expect(heatmapCells).not.toHaveCount(90)
  expect(await heatmapCells.count()).toBeGreaterThan(90)

  await habitRow.getByRole('link', { name: 'E2E Insights Habit' }).click()
  await expect(page).toHaveURL(new RegExp(`/habits/${habit.id}$`))
  await expect(page.locator('.habit-detail-page h1')).toHaveText('E2E Insights Habit')
})
