import { test, expect } from './fixtures.js'
import { apiPatch, seedGoal, seedHabit, sharedApi } from './helpers.js'

test('habits filters, creation, detail calendar, plan, backfill and rename', async ({ page }) => {
  const api = await sharedApi()
  let goal
  let trackHabit
  try {
    goal = await seedGoal(api, {
      title: 'E2E Habit Goal',
      description: 'Goal used to link habits during the Habits smoke test.',
    })

    trackHabit = await seedHabit(api, {
      title: 'E2E Habit Track',
      goalId: goal.id,
      schedule: {
        timesPerWeek: 7,
        skipsPerMonth: 2,
        unit: 'glass',
        targetAmount: 8,
      },
      months: [{ description: 'Drink eight glasses daily plan.' }],
    })

    await seedHabit(api, {
      title: 'E2E Habit Paused',
      schedule: { timesPerWeek: 7, skipsPerMonth: 2, paused: true },
    })

    const archived = await seedHabit(api, {
      title: 'E2E Habit Archived',
      schedule: { timesPerWeek: 7, skipsPerMonth: 2 },
    })
    await apiPatch(api, `/v1/habits/${archived.id}`, { archived: true }, 'archive seeded habit')
  } finally {
    await api.dispose()
  }

  await page.goto('/habits')
  await expect(page.locator('.habits-page h1')).toHaveText('Habits')
  await expect(page.locator('#habit-month-summary-heading')).toBeVisible()

  const habitCard = (title) => page.locator('.habit-card').filter({ hasText: title })
  await expect(habitCard('E2E Habit Track')).toBeVisible()
  await expect(habitCard('E2E Habit Paused')).toBeVisible()
  await expect(habitCard('E2E Habit Archived')).toBeVisible()

  const filterChip = (name) => page.locator('.filter-chip').filter({ hasText: new RegExp(`^${name}`) })

  await filterChip('Paused').click()
  await expect(habitCard('E2E Habit Paused')).toBeVisible()
  await expect(habitCard('E2E Habit Track')).toHaveCount(0)
  await expect(habitCard('E2E Habit Archived')).toHaveCount(0)

  await filterChip('Archived').click()
  await expect(habitCard('E2E Habit Archived')).toBeVisible()
  await expect(habitCard('E2E Habit Paused')).toHaveCount(0)

  await filterChip('All').click()
  await expect(habitCard('E2E Habit Track')).toBeVisible()
  await expect(habitCard('E2E Habit Paused')).toBeVisible()
  await expect(habitCard('E2E Habit Archived')).toBeVisible()

  await page.getByRole('button', { name: 'New habit' }).click()
  const createDialog = page.locator('.modal')
  await expect(createDialog.getByRole('heading', { name: 'New habit' })).toBeVisible()
  await page.fill('#new-habit-title', 'E2E Created Habit')
  await page.selectOption('#new-habit-goal', String(goal.id))
  await page.selectOption('#new-habit-times', '3')
  await page.check('#new-habit-measurable')
  await page.fill('#new-habit-unit', 'cup')
  await page.fill('#new-habit-target', '4')
  await createDialog.getByRole('button', { name: 'Create habit' }).click()
  await expect(
    page.getByText('Habit “E2E Created Habit” created and ready for today.'),
  ).toBeVisible()
  await expect(habitCard('E2E Created Habit')).toBeVisible()
  await expect(habitCard('E2E Created Habit')).toContainText('4 cup target')

  await habitCard('E2E Habit Track').getByRole('link', { name: 'View history' }).click()
  await expect(page).toHaveURL(new RegExp(`/habits/${trackHabit.id}$`))
  await expect(page.locator('.habit-detail-page h1')).toHaveText('E2E Habit Track')
  await expect(page.locator('.habit-detail-page .cal-cell').first()).toBeVisible()
  await expect(page.locator('#habit-plan-heading')).toBeVisible()
  await expect(page.locator('.month-plan-row')).toContainText('Drink eight glasses daily plan.')
  await expect(page.locator('#habit-schedule-heading')).toBeVisible()
  await expect(page.locator('#schedule-times')).toBeVisible()
  await expect(page.locator('#schedule-skips')).toBeVisible()
  await expect(page.locator('#schedule-target')).toHaveValue('8')

  const planRow = page.locator('.month-plan-row').first()
  await planRow.locator('.check-circle-btn').click()
  await expect(page.getByText(/plan marked as completed\./)).toBeVisible()
  await expect(planRow).toContainText('Completed')

  await page.getByRole('button', { name: 'Backfill a day' }).click()
  const backfill = page.locator('.modal')
  await expect(backfill.locator('#backfill-form')).toBeVisible()
  await expect(backfill.locator('#backfill-amount')).toBeVisible()
  await backfill.locator('#backfill-amount').fill('5.5')
  await backfill.getByRole('button', { name: 'Save check-in' }).click()
  await expect(page.getByText(/Check-in saved for/)).toBeVisible()
  await expect(page.locator('.modal')).toHaveCount(0)
  await expect(page.locator('.habit-detail-page .cal-cell.today')).toHaveClass(/done/)

  await page.getByRole('button', { name: 'Rename E2E Habit Track' }).click()
  const rename = page.locator('.modal')
  await expect(rename.locator('#rename-habit-title')).toBeVisible()
  await rename.locator('#rename-habit-title').fill('E2E Habit Renamed')
  await rename.getByRole('button', { name: 'Save changes' }).click()
  await expect(page.getByText('Habit renamed to “E2E Habit Renamed”.')).toBeVisible()
  await expect(page.locator('.habit-detail-page h1')).toHaveText('E2E Habit Renamed')
})
