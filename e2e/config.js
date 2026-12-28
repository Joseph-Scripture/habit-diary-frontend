import path from 'node:path'
import { fileURLToPath } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))

export const MOCK_AI_PORT = Number(process.env.E2E_MOCK_AI_PORT || 4010)
export const API_PORT = Number(process.env.E2E_API_PORT || 3101)
export const APP_PORT = Number(process.env.E2E_APP_PORT || 4174)

export const MOCK_AI_URL = `http://127.0.0.1:${MOCK_AI_PORT}`
export const API_URL = `http://localhost:${API_PORT}`
export const APP_URL = `http://localhost:${APP_PORT}`

export const AUTH_DIR = path.join(here, '.auth')
export const AUTH_FILE = path.join(AUTH_DIR, 'state.json')
export const USER_FILE = path.join(AUTH_DIR, 'user.json')

export const PASSWORD = (suffix) => `E2e!Passw0rd-${suffix}`
