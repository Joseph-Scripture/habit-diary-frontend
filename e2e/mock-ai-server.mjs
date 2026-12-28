import http from 'node:http'

const HOST = process.env.HOST || '127.0.0.1'
const PORT = Number(process.env.PORT || 4010)
const DELAY_MS = Number(process.env.MOCK_AI_DELAY_MS || 200)

function responseFor(schema) {
  const props = schema?.properties || {}

  if (props.milestones) {
    return {
      milestones: [
        {
          title: 'Run a 5 km under 30 minutes',
          description: 'Build speed gradually with two short interval sessions each week.',
        },
        {
          title: 'Complete 10 books',
          description: 'One book roughly every five weeks.',
        },
      ],
      habits: [
        {
          title: 'Strength training twice a week',
          unit: 'session',
          targetAmount: 1,
          timesPerWeek: 2,
        },
        {
          title: 'Read before bed',
          unit: null,
          targetAmount: null,
          timesPerWeek: 7,
        },
      ],
    }
  }

  if (props.tasks) {
    return {
      tasks: [
        { title: 'Book a gait analysis' },
        { title: 'Buy proper running shoes' },
      ],
      habits: [
        {
          title: 'Evening stretch',
          unit: 'min',
          targetAmount: 10,
          timesPerWeek: 5,
        },
      ],
    }
  }

  return {
    habits: [
      {
        title: 'Morning mobility routine',
        unit: 'min',
        targetAmount: 5,
        timesPerWeek: 7,
      },
    ],
  }
}

function sendJson(res, status, payload) {
  const body = JSON.stringify(payload)
  res.writeHead(status, {
    'content-type': 'application/json',
    'content-length': Buffer.byteLength(body),
  })
  res.end(body)
}

const server = http.createServer(async (req, res) => {
  if (req.method === 'GET' && req.url === '/health') {
    sendJson(res, 200, { status: 'ok' })
    return
  }

  if (req.method !== 'POST' || !req.url?.endsWith('/chat/completions')) {
    sendJson(res, 404, { error: 'not found' })
    return
  }

  let raw = ''
  for await (const chunk of req) raw += chunk

  let body = {}
  try {
    body = JSON.parse(raw)
  } catch {
    sendJson(res, 400, { error: 'invalid json' })
    return
  }

  const schema = body?.response_format?.json_schema?.schema
  const content = JSON.stringify(responseFor(schema))

  if (DELAY_MS > 0) await new Promise((resolve) => setTimeout(resolve, DELAY_MS))

  sendJson(res, 200, {
    id: 'mock-1',
    model: body?.model || 'mock-model',
    choices: [
      {
        index: 0,
        message: { role: 'assistant', content },
        finish_reason: 'stop',
      },
    ],
    usage: { prompt_tokens: 120, completion_tokens: 45 },
  })
})

server.listen(PORT, HOST, () => {
  process.stdout.write(`mock AI server listening on http://${HOST}:${PORT}\n`)
})

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => {
    server.close(() => process.exit(0))
    setTimeout(() => process.exit(0), 1000).unref()
  })
}
