import { test, expect } from './fixtures.js'
import { getToday, seedGoal, seedHabit, seedJournal, seedMilestone, seedTask, sharedApi } from './helpers.js'

test('today dashboard check-ins, tasks, milestones and journal snippet', async ({ page }) => {
  const api = await sharedApi()
  try {
    const today = await getToday(api)
    const day = today.diaryDay

    await seedHabit(api, {
      title: 'E2E Today Walk',
      schedule: { timesPerWeek: 7, skipsPerMonth: 2 },
    })
    await seedHabit(api, {
      title: 'E2E Today Skip',
      schedule: { timesPerWeek: 7, skipsPerMonth: 1 },
    })
    await seedHabit(api, {
      title: 'E2E Today Water',
      schedule: {
        timesPerWeek: 7,
        skipsPerMonth: 2,
        unit: 'glass',
        targetAmount: 8,
      },
    })

    const goal = await seedGoal(api, {
      title: 'E2E Today Goal',
      description: 'Seeded for the Today dashboard smoke test.',
    })
    const milestone = await seedMilestone(api, goal.id, {
      title: 'E2E Today Milestone',
      dueDate: day,
    })
    await seedTask(api, goal.id, {
      title: 'E2E Today Task',
      dueDate: day,
      milestoneId: milestone.id,
    })
    await seedJournal(api, day, 'Today I walked and wrote a journal line.')
  } finally {
    await api.dispose()
  }

  await page.goto('/')
  await expect(page.locator('.today-page')).toBeVisible()
  await expect(page.locator('.today-page h1')).toBeVisible()

  const habitRow = (title) =>
    page.locator('.today-page article.habit').filter({ hasText: title })

  const walkRow = habitRow('E2E Today Walk')
  await expect(walkRow).toBeVisible()
  await walkRow.locator('.check-btn').click()
  await expect(walkRow).toHaveClass(/is-done/)
  await expect(walkRow.locator('.habit-state-done')).toBeVisible()
  await walkRow.locator('.undo-btn').click()
  await expect(walkRow.locator('.check-btn')).toBeVisible()
  await expect(walkRow).not.toHaveClass(/is-done/)

  const skipRow = habitRow('E2E Today Skip')
  await skipRow.locator('.skip-btn').click()
  await expect(skipRow).toHaveClass(/is-skipped/)
  await expect(skipRow.locator('.habit-state-skipped')).toBeVisible()
  await skipRow.locator('.undo-btn').click()
  await expect(skipRow.locator('.skip-btn')).toBeVisible()
  await expect(skipRow).not.toHaveClass(/is-skipped/)

  const waterRow = habitRow('E2E Today Water')
  await waterRow.locator('.check-btn').click()
  const amountForm = waterRow.locator('.amount-form')
  await expect(amountForm).toBeVisible()
  await expect(amountForm.locator('.amount-input')).toHaveValue('8')
  await amountForm.locator('.amount-input').fill('6.5')
  await amountForm.getByRole('button', { name: 'Save' }).click()
  await expect(waterRow).toHaveClass(/is-done/)
  await expect(waterRow).toContainText('6.5 of 8 glass logged')

  const tasksCard = page.locator('section[aria-labelledby="tasks-title"]')
  const taskRow = tasksCard.locator('li.task-row').filter({ hasText: 'E2E Today Task' })
  await expect(taskRow).toBeVisible()
  const taskToggle = taskRow.locator('.check-circle-btn')
  await expect(taskToggle).toHaveAttribute('aria-pressed', 'false')
  await taskToggle.click()
  await expect(taskRow).toHaveClass(/is-completed/)
  await expect(taskToggle).toHaveAttribute('aria-pressed', 'true')

  const milestonesCard = page.locator('section[aria-labelledby="milestones-title"]')
  const milestoneRow = milestonesCard.locator('li.ms-row').filter({ hasText: 'E2E Today Milestone' })
  await expect(milestoneRow).toBeVisible()
  await expect(milestoneRow).toContainText('Due today')

  const journalCard = page.locator('section[aria-labelledby="journal-title"]')
  await expect(journalCard).toContainText('Today I walked and wrote a journal line.')
})
