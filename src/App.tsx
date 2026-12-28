import React, { useState, useEffect } from 'react'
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

interface Character {
  id: string
  name: string
  uuid: string
  canonicalIdentity: string
  approved: boolean
  version: number
  referenceImages: string[]
  voiceProfile: 'selected' | 'not_selected'
}

const App: React.FC = () => {
  const [status, setStatus] = useState<ServiceStatus>({
    ollama: 'checking',
    comfyui: 'checking',
    workspace: 'not_selected',
  })

  const [workspacePath, setWorkspacePath] = useState<string>('')
  const [OllamaAvailable, setOllamaAvailable] = useState<boolean>(false)
  const [ ComfyUIAvailable, setComfyUIAvailable] = useState<boolean>(false)

  const [projects, setProjects] = useState<Project[]>([])
  const [characters, setCharacters] = useState<Character[]>([])
  const [newProjectName, setNewProjectName] = useState<string>('')
  const [newCharacterName, setNewCharacterName] = useState<string>('')

  useEffect(() => {
    // Check Ollama connection
    const checkOllama = async () => {
      try {
        const res = await fetch('http://127.0.0.1:11434/api/tags', { timeout: 3000 })
        if (res.ok) {
          setOllamaAvailable(true)
          setStatus(prev => ({ ...prev, ollama: 'connected' }))
        } else {
          setStatus(prev => ({ ...prev, ollama: 'error' }))
        }
      } catch {
        setStatus(prev => ({ ...prev, ollama: 'disconnected' }))
      }
    }

    // Check ComfyUI connection
    const checkComfyUI = async () => {
      try {
        const res = await fetch('http://127.0.0.1:8188/system_stats', { timeout: 3000 })
        if (res.ok) {
          setComfyUIAvailable(true)
          setStatus(prev => ({ ...prev, comfyui: 'connected' }))
        } else {
          setStatus(prev => ({ ...prev, comfyui: 'error' }))
        }
      } catch {
        setStatus(prev => ({ ...prev, comfyui: 'disconnected' }))
      }
    }

    checkOllama()
    checkComfyUI()
  }, [])

  const selectWorkspace = async () => {
    const selected = 'D:/AI_STUDIO'
    setWorkspacePath(selected)
    setStatus(prev => ({ ...prev, workspace: 'selected' }))

    // After selecting workspace, re-check services
    const checkOllama = async () => {
      try {
        const res = await fetch('http://127.0.0.1:11434/api/tags', { timeout: 3000 })
        if (res.ok) {
          setOllamaAvailable(true)
          setStatus(prev => ({ ...prev, ollama: 'connected' }))
        } else {
          setStatus(prev => ({ ...prev, ollama: 'error' }))
        }
      } catch {
        setStatus(prev => ({ ...prev, ollama: 'disconnected' }))
      }
    }

    const checkComfyUI = async () => {
      try {
        const res = await fetch('http://127.0.0.1:8188/system_stats', { timeout: 3000 })
        if (res.ok) {
          setComfyUIAvailable(true)
          setStatus(prev => ({ ...prev, comfyui: 'connected' }))
        } else {
          setStatus(prev => ({ ...prev, comfyui: 'error' }))
        }
      } catch {
        setStatus(prev => ({ ...prev, comfyui: 'disconnected' }))
      }
    }

    checkOllama()
    checkComfyUI()
  }

  const createProject = () => {
    if (!newProjectName.trim()) return
    const newProject: Project = {
      id: Date.now().toString(),
      name: newProjectName,
      description: 'New story project',
      created: new Date().toISOString(),
      status: 'idle',
    }
    setProjects(prev => [...prev, newProject])
    setNewProjectName('')
    console.log('Project created:', newProject)
  }

  const createCharacter = () => {
    if (!newCharacterName.trim()) return
    const newCharacter: Character = {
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
    setNewCharacterName('')
    console.log('Character created:', newCharacter)
  }

  return (
    <div className="app-container">
      <header>
        <h1>StoryForge Studio</h1>
        <p>AI Animation & Video Production Studio</p>
      </header>

      <main>
        <SetupWizard
          workspacePath={workspacePath}
          setWorkspacePath={selectWorkspace}
          status={status}
          OllamaAvailable={OllamaAvailable}
          ComfyUIAvailable={ComfyUIAvailable}
        />

        {status.workspace === 'selected' && (
          <ProductionPanel
            projects={projects}
            setProjects={setProjects}
            characters={characters}
            setCharacters={setCharacters}
            newProjectName={newProjectName}
            setNewProjectName={setNewProjectName}
            newCharacterName={newCharacterName}
            setNewCharacterName={setNewCharacterName}
            OllamaAvailable={OllamaAvailable}
            ComfyUIAvailable={ComfyUIAvailable}
          />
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
            StoryForge Studio needs a workspace directory to store projects,
            characters, models, and generated media. The default is
            <code>D:\AI_STUDIO</code> on Windows.
          </p>
          <button
            onClick={selectWorkspace}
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
  projects: Project[]
  setProjects: (projects: Project[]) => void
  characters: Character[]
  setCharacters: (characters: Character[]) => void
  newProjectName: string
  setNewProjectName: (name: string) => void
  newCharacterName: string
  setNewCharacterName: (name: string) => void
  OllamaAvailable: boolean
  ComfyUIAvailable: boolean
}

const ProductionPanel: React.FC<ProductionPanelProps> = ({
  projects,
  setProjects,
  characters,
  setCharacters,
  newProjectName,
  setNewProjectName,
  newCharacterName,
  setNewCharacterName,
  OllamaAvailable,
  ComfyUIAvailable
}) => {
  const createProject = () => {
    if (!newProjectName.trim()) return
    const newProject: Project = {
      id: Date.now().toString(),
      name: newProjectName,
      description: 'New story project',
      created: new Date().toISOString(),
      status: 'idle',
    }
    setProjects(prev => [...prev, newProject])
    setNewProjectName('')
    console.log('Project created:', newProject)
  }

  const createCharacter = () => {
    if (!newCharacterName.trim()) return
    const newCharacter: Character = {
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
    setNewCharacterName('')
    console.log('Character created:', newCharacter)
  }

  return (
    <div className="production-panel">
      <h2>Production Dashboard</h2>

      {/* Projects section */}
      <div className="panel-section">
        <h3>Projects</h3>
        <div className="input-group">
          <input
            type="text"
            value={newProjectName}
            onChange={(e) => setNewProjectName(e.target.value)}
            placeholder="New project name"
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

      {/* Characters section */}
      <div className="panel-section">
        <h3>Character Library</h3>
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
    </div>
  )
}

export default App
