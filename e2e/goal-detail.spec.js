import { test, expect } from './fixtures.js'
import { seedGoal, seedHabit, seedMilestone, seedTask, sharedApi } from './helpers.js'

test('goal detail shows milestones, tasks and linked habits and adds a task', async ({ page }) => {
  const api = await sharedApi()
  let goal
  let milestone
  try {
    goal = await seedGoal(api, {
      title: 'E2E Detail Goal',
      description: 'Goal used to verify the detail workspace.',
    })
    milestone = await seedMilestone(api, goal.id, {
      title: 'E2E Detail Milestone',
      description: 'Milestone description for the detail smoke test.',
    })
    await seedTask(api, goal.id, {
      title: 'E2E Detail Task',
      milestoneId: milestone.id,
    })
    await seedHabit(api, {
      title: 'E2E Detail Habit',
      goalId: goal.id,
      milestoneId: milestone.id,
    })
  } finally {
    await api.dispose()
  }

  await page.goto(`/goals/${goal.id}`)
  await expect(page.locator('.goal-detail-page h1')).toHaveText('E2E Detail Goal')
  await expect(page.locator('.goal-detail-page')).toContainText('E2E Detail Goal')
  await expect(page.locator('.summary-grid')).toBeVisible()

  const milestoneRow = page.locator('li.milestone-item').filter({ hasText: 'E2E Detail Milestone' })
  await expect(milestoneRow).toBeVisible()
  await expect(milestoneRow).toContainText('Milestone description for the detail smoke test.')

  const taskRow = page.locator('li.task-item').filter({ hasText: 'E2E Detail Task' })
  await expect(taskRow).toBeVisible()
  const taskToggle = taskRow.locator('.check-circle-btn')
  await expect(taskToggle).toHaveAttribute('aria-pressed', 'false')
  await taskToggle.click()
  await expect(taskRow).toHaveClass(/is-completed/)
  await expect(taskToggle).toHaveAttribute('aria-pressed', 'true')
  await expect(page.getByText('Task “E2E Detail Task” completed.')).toBeVisible()

  const milestoneToggle = milestoneRow.locator('.check-circle-btn')
  await expect(milestoneToggle).toHaveAttribute('aria-pressed', 'false')
  await milestoneToggle.click()
  await expect(milestoneRow).toHaveClass(/is-completed/)
  await expect(milestoneToggle).toHaveAttribute('aria-pressed', 'true')
  await expect(page.getByText('Milestone “E2E Detail Milestone” completed.')).toBeVisible()

  const habitRow = page.locator('.goal-habit-row').filter({ hasText: 'E2E Detail Habit' })
  await expect(habitRow).toBeVisible()

  const tasksSection = page.locator('section[aria-labelledby="goal-tasks-heading"]')
  await tasksSection.getByRole('button', { name: 'Add task' }).click()
  const dialog = page.locator('.modal')
  await expect(dialog.getByRole('heading', { name: 'Add task' })).toBeVisible()
  await page.fill('#task-title', 'E2E Added Task')
  await page.selectOption('#task-milestone', String(milestone.id))
  await dialog.getByRole('button', { name: 'Add task' }).click()
  await expect(page.getByText('Task “E2E Added Task” added.')).toBeVisible()
  await expect(page.locator('li.task-item').filter({ hasText: 'E2E Added Task' })).toBeVisible()

  const aiCard = page.locator('.goal-detail-page .ai-card')
  await expect(aiCard).toBeVisible()
  await aiCard.getByRole('link', { name: 'Open AI assistant' }).click()
  await expect(page).toHaveURL(new RegExp(`/ai\\?goalId=${goal.id}&kind=plan_goal$`))
  await expect(page.locator('.ai-page h1')).toHaveText('AI Assistant')
  await expect(page.locator('#ai-goal')).toHaveValue(String(goal.id))
})
