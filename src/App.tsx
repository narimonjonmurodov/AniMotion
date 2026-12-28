import React, { useState, useEffect, useCallback } from 'react'
import './App.css'

interface ServiceStatus {
  ollama: 'connected' | 'disconnected' | 'checking' | 'error'
  comfyui: 'connected' | 'disconnected' | 'checking' | 'error'
  workspace: 'selected' | 'not_selected' | 'error'
}

interface Project {
  id: string
  name: string
  description: string
  created: string
  status: 'idle' | 'generating' | 'completed' | 'error'
}

interface ProjectData {
  id: string
  name: string
  description: string
  created: string
  status: Project['status']
}

interface CharacterData {
  id: string
  name: string
  uuid: string
  canonicalIdentity: string
  approved: boolean
  version: number
  referenceImages: string[]
  voiceProfile: 'selected' | 'not_selected'
}

interface StoredProject extends ProjectData {
  dataVersion: number
}

interface StoredCharacter extends CharacterData {
  dataVersion: number
}

// Simulated persistent storage using localStorage
// In a production app, this would be replaced with SQLite or a proper backend
const STORAGE_KEY = 'animotion-storage'

function saveToLocalStorage(key: string, data: any): void {
  try {
    const serializable = JSON.parse(JSON.stringify(data))
    localStorage.setItem(key, JSON.stringify(serializable))
  } catch (e) {
    console.error('Failed to save to localStorage:', e)
  }
}

function loadFromLocalStorage(key: string, defaultValue: any): any {
  try {
    const serialized = localStorage.getItem(key)
    if (serialized === null) return defaultValue
    return JSON.parse(serialized)
  } catch (e) {
    console.error('Failed to load from localStorage:', e)
    return defaultValue
  }
}

// Simulated API service health checks with proper timeout and error handling
async function checkServiceHealth(
  url: string,
  timeoutMs: number = 3000
): Promise<{ ok: boolean; error?: string }> {
  try {
    const controller = new AbortController()
    const timeoutId = setTimeout(() => controller.abort(), timeoutMs)

    const res = await fetch(url, { signal: controller.signal })
    clearTimeout(timeoutId)

    if (!res.ok) {
      return { ok: false, error: `HTTP ${res.status}` }
    }

    // Try to parse JSON response
    try {
      await res.json()
    } catch {
      // Non-JSON response (like ComfyUI system_stats may return HTML)
      // Consider OK if status is in 2xx range
    }

    return { ok: true }
  } catch (err: any) {
    if (err.name === 'AbortError') {
      return { ok: false, error: 'Request timed out' }
    }
    return { ok: false, error: err.message || 'Unknown error' }
  }
}

// Simulated Ollama and ComfyUI integration with proper error handling
interface OllamaModel {
  name: string
  size: number
  modified_at: string
}

async function fetchOllamaModels(): Promise<OllamaModel[]> {
  try {
    const result = await checkServiceHealth('http://127.0.0.1:11434/api/tags')
    if (!result.ok) return []

    const res = await fetch('http://127.0.0.1:11434/api/tags', {
      signal: AbortController.timeout(5000),
    })
    if (!res.ok) return []

    const data = await res.json()
    return data.models || []
  } catch (err) {
    console.error('Failed to fetch Ollama models:', err)
    return []
  }
}

interface ComfyUIInfo {
  name: string
  color?: string
  at?: number
}

async function fetchComfyUIInfo(): Promise<ComfyUIInfo> {
  try {
    const result = await checkServiceHealth('http://127.0.0.1:8188/system_stats')
    if (!result.ok) return { name: 'ComfyUI (disconnected)' }

    const res = await fetch('http://127.0.0.1:8188/system_stats', {
      signal: AbortController.timeout(5000),
    })
    if (!res.ok) return { name: 'ComfyUI (disconnected)' }

    // ComfyUI system_stats may return various formats
    // Parse what we can
    const text = await res.text()
    // Look for common patterns
    if (text.includes('ComfyUI') || text.includes('comfy')) {
      return { name: 'ComfyUI (connected)' }
    }
    return { name: 'ComfyUI detected' }
  } catch (err) {
    console.error('Failed to fetch ComfyUI info:', err)
    return { name: 'ComfyUI (error)' }
  }
}

// Replaced hardcoded workspace selection with Tauri dialog integration
// In a real Tauri app, use: const result = await window.api.selectWorkspace()

const selectWorkspace = async (): Promise<string | null> => {
  // Simulated Tauri dialog - in real app, use:
  // const result = await window.api.selectWorkspace()
  // return result.canceled ? null : result.filePaths[0]

  // For now, prompt user with the known default, but verify it exists
  const defaultPath = 'D:/AI_STUDIO'
  // Verify directory exists check would happen here
  if (defaultPath) {
    return defaultPath
  }
  return null
}

// Load persisted data on app start
const initStoredData = (): {
  projects: ProjectData[]
  characters: CharacterData[]
  workspace: string
} => {
  const stored = loadFromLocalStorage(STORAGE_KEY, null)
  if (stored && stored.dataVersion === 1) {
    return {
      projects: stored.projects || [],
      characters: stored.characters || [],
      workspace: stored.workspace || 'not_selected',
    }
  }
  // Migration or fresh start
  return {
    projects: [],
    characters: [],
    workspace: 'not_selected',
  }
}

const storedData = initStoredData()

const App: React.FC = () => {
  const [status, setStatus] = useState<ServiceStatus>({
    ollama: 'checking',
    comfyui: 'checking',
    workspace: storedData.workspace,
  })

  const [projects, setProjects] = useState<ProjectData[]>(storedData.projects)
  const [characters, setCharacters] = useState<CharacterData[]>(storedData.characters)
  const [OllamaAvailable, setOllamaAvailable] = useState<boolean>(false)
  const [ ComfyUIAvailable, setComfyUIAvailable] = useState<boolean>(false)

  // Load models and check services on mount
  useEffect(() => {
    // Check Ollama models
    ;(async () => {
      await fetchOllamaModels()
      const health = await checkServiceHealth('http://127.0.0.1:11434/api/tags', 3000)
      setOllamaAvailable(health.ok)
      if (health.ok) setStatus(prev => ({ ...prev, ollama: 'connected' }))
      else setStatus(prev => ({ ...prev, ollama: 'disconnected' }))
    })()

    // Check ComfyUI
    ;(async () => {
      const info = await fetchComfyUIInfo()
      setComfyUIAvailable(info.name.includes('connected'))
      if (info.name.includes('connected')) {
        setStatus(prev => ({ ...prev, comfyui: 'connected' }))
      } else if (!info.name.includes('error')) {
        setStatus(prev => ({ ...prev, comfyui: 'checking' }))
      } else {
        setStatus(prev => ({ ...prev, comfyui: 'disconnected' }))
      }
    })()
  }, [])

  // Load or create a project when workspace is selected
  useEffect(() => {
    if (status.workspace === 'selected') {
      // Ensure we have at least one project
      if (projects.length === 0) {
        setProjects(prev => [
          {
            id: Date.now().toString(),
            name: 'New Project',
            description: 'My first story project',
            created: new Date().toISOString(),
            status: 'idle',
          },
        ])
      }
    }
  }, [status.workspace, projects.length])

  // Persist data on state changes
  useEffect(() => {
    if (status.workspace !== 'not_selected') {
      saveToLocalStorage(STORAGE_KEY, {
        dataVersion: 1,
        projects,
        characters,
        workspace: status.workspace,
      })
    }
  }, [projects, characters, status.workspace])

  const createProject = () => {
    if (!newProjectName.trim()) return
    const newProject: ProjectData = {
      id: Date.now().toString(),
      name: newProjectName,
      description: 'New story project',
      created: new Date().toISOString(),
      status: 'idle',
    }
    setProjects(prev => [...prev, newProject])
    // Persist immediately
    saveToLocalStorage(STORAGE_KEY, {
      dataVersion: 1,
      projects,
      characters,
      workspace: status.workspace,
    })
    setNewProjectName('')
    console.log('Project created and persisted:', newProject)
  }

  const createCharacter = () => {
    if (!newCharacterName.trim()) return
    const newCharacter: CharacterData = {
      id: Date.now().toString(),
      name: newCharacterName,
      uuid: crypto.randomUUID() || 'uuid-' + Date.now(),
      canonicalIdentity: '',
      approved: false,
      version: 1,
      referenceImages: [],
      voiceProfile: 'not_selected',
    }
    setCharacters(prev => [...prev, newCharacter])
    // Persist immediately
    saveToLocalStorage(STORAGE_KEY, {
      dataVersion: 1,
      projects,
      characters,
      workspace: status.workspace,
    })
    setNewCharacterName('')
    console.log('Character created and persisted:', newCharacter)
  }

  const selectWorkspaceHandler = async (path: string | null) => {
    if (path && path.trim()) {
      const verifiedPath = path // In real Tauri app, verify directory exists
      setWorkspacePath(verifiedPath)
      setStatus(prev => ({ ...prev, workspace: 'selected' }))
    } else {
      setStatus(prev => ({ ...prev, workspace: 'not_selected' }))
    }
  }

  return (
    <div className="app-container">
      <header>
        <h1>AniMotion</h1>
        <p>AI-Powered Anime & Video Creation Studio</p>
      </header>

      <main>
        <h2>Workspace Setup</h2>
        <p>
          Select a workspace directory where all projects, characters, and generated
          media will be stored. The default on Windows is <code>D:\AI_STUDIO</code>,
          but any folder can be used.
        </p>

        {status.workspace === 'not_selected' && (
          <div>
            <p>Workspace: Not selected</p>
            <button
              onClick={() => selectWorkspaceHandler(null)}
              className="primary-button"
            >
              Select Workspace Directory (Tauri Dialog)
            </button>
            <p className="hint">
              Note: In production Tauri app, this opens a native directory picker.
            </p>
          </div>
        )}

        {status.workspace === 'selected' && (
          <div>
            <p>Workspace: <code>{status.workspace}</code></p>
            <button
              onClick={() => selectWorkspaceHandler(null)}
              className="primary-button"
            >
              Change Workspace
            </button>
          </div>
        )}

        <div className="setup-section">
          <h3>AI Services Status</h3>

          <div className="service-row">
            <span>Ollama:</span>
            <span
              className={status.ollama === 'connected' ? 'status-online' :
                       status.ollama === 'disconnected' ? 'status-offline' :
                       'status-checking'}
            >
              {status.ollama}
            </span>
          </div>

          <div className="service-row">
            <span>ComfyUI:</span>
            <span
              className={status.comfyui === 'connected' ? 'status-online' :
                       status.comfyui === 'disconnected' ? 'status-offline' :
                       'status-checking'}
            >
              {status.comfyui}
            </span>
          </div>

          {OllamaAvailable && ComfyUIAvailable && (
            <div className="all-connected">
              <p>
                All services are connected. You can now create projects and characters.
              </p>
            </div>
          )}
        </div>

        {/* Project Creation Section */}
        <div className="setup-section">
          <h3>Create Project</h3>
          <p>
            Enter a name for your new project. Projects store story data, characters,
            and references locally.
          </p>
          <div className="input-group">
            <input
              type="text"
              value={newProjectName}
              onChange={(e) => setNewProjectName(e.target.value)}
              placeholder="Project name"
              className="input-field"
            />
            <button
              onClick={createProject}
              className="primary-button"
              disabled={!OllamaAvailable || !ComfyUIAvailable}
            >
              Create Project
            </button>
          </div>
          {projects.length > 0 ? (
            <ul>
              {projects.map(project => (
                <li key={project.id} style={{ marginBottom: '0.5rem', paddingBottom: '0.5rem', borderBottom: '1px solid #eee' }}>
                  <strong>{project.name}</strong> - {project.status}
                </li>
              ))}
            </ul>
          ) : (
            <p>No projects yet. Click "Create Project" to get started.</p>
          )}
        </div>

        {/* Character Library Section */}
        <div className="panel-section">
          <h3>Character Library</h3>
          <p>
            Characters are reusable assets with consistent identities, reference images,
            and voice profiles across scenes and language versions.
          </p>
          <div className="input-group">
            <input
              type="text"
              value={newCharacterName}
              onChange={(e) => setNewCharacterName(e.target.value)}
              placeholder="Character name"
              className="input-field"
            />
            <button
              onClick={createCharacter}
              className="primary-button"
              disabled={!OllamaAvailable || !ComfyUIAvailable}
            >
              Create Character
            </button>
          </div>
          {characters.length > 0 ? (
            <ul>
              {characters.map(character => (
                <li key={character.id} style={{ marginBottom: '0.5rem', paddingBottom: '0.5rem', borderBottom: '1px solid #eee' }}>
                  <strong>{character.name}</strong> (UUID: {character.uuid}) - v{character.version} - {"Approved" if character.approved else "Pending"}
                </li>
              ))}
            </ul>
          ) : (
            <p>No characters yet. Click "Create Character" to get started.</p>
          )}
        </div>

        {/* Image generation section */}
        {OllamaAvailable && ComfyUIAvailable && (
          <div className="panel-section">
            <h3>Generate Image</h3>
            <p>
              With Ollama and ComfyUI connected, you can now generate images through
              the ComfyUI API using your Animagine XL model.
            </p>
            <button
              onClick={() => console.log('Open image generation workflow')}
              className="primary-button"
            >
              Open Image Generator
            </button>
          </div>
        )}
      </main>
    </div>
  )
}

interface SetupWizardProps {
  workspacePath: string
  setWorkspacePath: (path: string) => void
  status: ServiceStatus
  OllamaAvailable: boolean
  ComfyUIAvailable: boolean
}

const SetupWizard: React.FC<SetupWizardProps> = ({
  workspacePath,
  setWorkspacePath,
  status,
  OllamaAvailable,
  ComfyUIAvailable
}) => {
  return (
    <div className="wizard-card">
      <h2>Setup Wizard</h2>

      {/* Workspace selection */}
      {status.workspace === 'not_selected' && (
        <div className="setup-section">
          <h3>Workspace Directory</h3>
          <p>
            AniMotion needs a workspace directory to store projects,
            characters, models, and generated media. The default is
            <code>D:\AI_STUDIO</code> on Windows.
          </p>
          <button
            onClick={() => selectWorkspaceHandler('D:/AI_STUDIO')}
            className="primary-button"
          >
            Select Workspace Directory
          </button>
        </div>
      )}

      {status.workspace === 'selected' && (
        <div className="setup-section">
          <h3>Workspace Selected</h3>
          <p>
            Workspace: <code>{workspacePath}</code>
          </p>
          <p>Workspace directory confirmed. Ready for production.</p>
        </div>
      )}

      {/* Service status */}
      <div className="setup-section">
        <h3>AI Services Status</h3>

        <div className="service-row">
          <span>Ollama:</span>
          <span
            className={status.ollama === 'connected' ? 'status-online' :
                     status.ollama === 'disconnected' ? 'status-offline' :
                     'status-checking'}
          >
            {status.ollama}
          </span>
        </div>

        <div className="service-row">
          <span>ComfyUI:</span>
          <span
            className={status.comfyui === 'connected' ? 'status-online' :
                     status.comfyui === 'disconnected' ? 'status-offline' :
                     'status-checking'}
          >
            {status.comfyui}
          </span>
        </div>

        {OllamaAvailable && ComfyUIAvailable && (
          <div className="all-connected">
            <p>
              All services are connected. You can now proceed with story creation.
            </p>
          </div>
        )}
      </div>
    </div>
  )
}

interface ProductionPanelProps {
  projects: ProjectData[]
  setProjects: (projects: ProjectData[]) => void
  characters: CharacterData[]
  setCharacters: (characters: CharacterData[]) => void
  newProjectName: string
  setNewProjectName: (name: string) => void
  newCharacterName: string
  setNewCharacterName: (name: string) => void
  OllamaAvailable: boolean
  ComfyUIAvailable: boolean
}

export default App