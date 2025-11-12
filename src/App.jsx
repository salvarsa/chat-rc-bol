import { useState, useRef, useEffect } from 'react'
import './App.css'

const WEBHOOK_TEST = 'http://localhost:5678/webhook-test/06106647-914c-4456-8b60-76c1ccf396f7'
const WEBHOOK_PROD = 'http://localhost:5678/webhook/06106647-914c-4456-8b60-76c1ccf396f7'

// Función para generar un sessionId único
const generateSessionId = () => {
  return `session_${Date.now()}_${Math.random().toString(36).substring(2, 15)}`
}

function App() {
  const [messages, setMessages] = useState([])
  const [documentType, setDocumentType] = useState('RC')
  const [selectedFiles, setSelectedFiles] = useState([])
  const [isProduction, setIsProduction] = useState(false)
  const [isSending, setIsSending] = useState(false)
  const [messageText, setMessageText] = useState('')
  const [sessionId, setSessionId] = useState('')
  const [isWaitingResponse, setIsWaitingResponse] = useState(false)
  const fileInputRef = useRef(null)

  // Generar sessionId al montar el componente
  useEffect(() => {
    const storedSessionId = localStorage.getItem('chat-session-id')
    if (storedSessionId) {
      setSessionId(storedSessionId)
    } else {
      const newSessionId = generateSessionId()
      setSessionId(newSessionId)
      localStorage.setItem('chat-session-id', newSessionId)
    }
  }, [])

  const handleFileChange = (e) => {
    const files = Array.from(e.target.files)
    const validFiles = files.filter(file => {
      const type = file.type
      return (
        type === 'application/pdf' ||
        type === 'image/png' ||
        type === 'image/jpeg' ||
        type === 'image/jpg'
      )
    })
    setSelectedFiles(prev => [...prev, ...validFiles])
  }

  const removeFile = (index) => {
    setSelectedFiles(prev => prev.filter((_, i) => i !== index))
  }

  const handleSend = async () => {
    if (selectedFiles.length === 0 && !messageText.trim()) {
      alert('Por favor escribe un mensaje o selecciona al menos un archivo')
      return
    }

    setIsSending(true)

    try {
      const formData = new FormData()
      formData.append('documentType', documentType)
      formData.append('sessionId', sessionId)
      
      if (messageText.trim()) {
        formData.append('message', messageText.trim())
      }
      
      selectedFiles.forEach((file, index) => {
        formData.append(`files`, file)
      })

      const webhook = isProduction ? WEBHOOK_PROD : WEBHOOK_TEST

      const response = await fetch(webhook, {
        method: 'POST',
        body: formData
      })

      // Verificar si la respuesta es exitosa antes de parsear JSON
      if (!response.ok) {
        let errorMessage = `Error ${response.status}: ${response.statusText}`
        
        // Intentar obtener el mensaje de error del cuerpo si existe
        try {
          const errorText = await response.text()
          if (errorText) {
            try {
              const errorJson = JSON.parse(errorText)
              errorMessage = errorJson.message || errorJson.hint || errorMessage
            } catch {
              errorMessage = errorText || errorMessage
            }
          }
        } catch (e) {
          // Si no se puede leer el error, usar el mensaje por defecto
        }
        
        alert(`Error al enviar los archivos: ${errorMessage}`)
        setIsWaitingResponse(false)
        
        const newMessage = {
          id: Date.now(),
          type: 'sent',
          documentType,
          text: messageText.trim(),
          files: selectedFiles.map(f => f.name),
          timestamp: new Date().toLocaleTimeString(),
          success: false
        }
        
        setMessages(prev => [...prev, newMessage])
        setSelectedFiles([])
        setMessageText('')
        
        if (fileInputRef.current) {
          fileInputRef.current.value = ''
        }
        
        return
      }

      // Mensaje enviado por el usuario
      const sentMessage = {
        id: Date.now(),
        type: 'sent',
        documentType,
        text: messageText.trim(),
        files: selectedFiles.map(f => f.name),
        timestamp: new Date().toLocaleTimeString(),
        success: true
      }

      // Agregar mensaje del usuario inmediatamente y mostrar animación de espera
      setMessages(prev => [...prev, sentMessage])
      setSelectedFiles([])
      setMessageText('')
      setIsWaitingResponse(true)
      
      if (fileInputRef.current) {
        fileInputRef.current.value = ''
      }

      // Solo parsear JSON si la respuesta es exitosa
      const result = await response.json()

      // Mensaje de respuesta del servidor
      const receivedMessage = {
        id: Date.now() + 1,
        type: 'received',
        text: result.output || result.message || 'Mensaje recibido correctamente',
        timestamp: new Date().toLocaleTimeString(),
        success: true
      }

      // Agregar respuesta y ocultar animación
      setIsWaitingResponse(false)
      setMessages(prev => [...prev, receivedMessage])
    } catch (error) {
      console.error('Error:', error)
      alert('Error al enviar los archivos: ' + error.message)
      setIsWaitingResponse(false)
      
      const newMessage = {
        id: Date.now(),
        type: 'sent',
        documentType,
        text: messageText.trim(),
        files: selectedFiles.map(f => f.name),
        timestamp: new Date().toLocaleTimeString(),
        success: false
      }
      
      setMessages(prev => [...prev, newMessage])
    } finally {
      setIsSending(false)
    }
  }
  const formatFileSize = (bytes) => {
    if (bytes === 0) return '0 Bytes'
    const k = 1024
    const sizes = ['Bytes', 'KB', 'MB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i]
  }

  return (
    <div className="app">
      <div className="chat-container">
        <div className="chat-header">
          <h1 className="title">
            <span className="title-gradient">Chat</span> Documentos
          </h1>
          <div className="environment-toggle">
            <button
              className={!isProduction ? 'active' : ''}
              onClick={() => setIsProduction(false)}
            >
              Test
            </button>
            <button
              className={isProduction ? 'active' : ''}
              onClick={() => setIsProduction(true)}
            >
              Producción
            </button>
          </div>
        </div>

        <div className="messages-container">
          {messages.length === 0 ? (
            <div className="empty-state">
              <div className="empty-icon">📄</div>
              <p>Adjunta archivos RC o BOL para comenzar</p>
            </div>
          ) : (
            <>
              {messages.map((msg) => (
                <div key={msg.id} className={`message ${msg.type}`}>
                  {msg.type === 'sent' && (
                    <div className="message-header">
                      <span className="message-type">{msg.documentType}</span>
                      <span className="message-time">{msg.timestamp}</span>
                    </div>
                  )}
                  {msg.type === 'received' && (
                    <div className="message-header">
                      <span className="message-time">{msg.timestamp}</span>
                    </div>
                  )}
                  {msg.text && (
                    <div className="message-text">
                      {msg.text}
                    </div>
                  )}
                  {msg.files && msg.files.length > 0 && (
                    <div className="message-files">
                      {msg.files.map((file, idx) => (
                        <span key={idx} className="file-tag">
                          📎 {file}
                        </span>
                      ))}
                    </div>
                  )}
                  {msg.type === 'sent' && (
                    <div className={`status ${msg.success ? 'success' : 'error'}`}>
                      {msg.success ? '✓ Enviado' : '✗ Error'}
                    </div>
                  )}
                </div>
              ))}
              
              {isWaitingResponse && (
                <div className="message received typing-indicator">
                  <div className="typing-dots">
                    <span></span>
                    <span></span>
                    <span></span>
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        <div className="input-container">
          <div className="top-controls">
            <div className="document-type-selector">
              <label>Tipo de Documento:</label>
              <div className="type-buttons">
                <button
                  className={`type-btn ${documentType === 'RC' ? 'active' : ''}`}
                  onClick={() => setDocumentType('RC')}
                >
                  RC
                </button>
                <button
                  className={`type-btn ${documentType === 'BOL' ? 'active' : ''}`}
                  onClick={() => setDocumentType('BOL')}
                >
                  BOL
                </button>
              </div>
            </div>

            <div className="file-upload-area">
              <input
                ref={fileInputRef}
                type="file"
                multiple
                accept=".pdf,.png,.jpeg,.jpg"
                onChange={handleFileChange}
                className="file-input"
                id="file-input"
              />
              <label htmlFor="file-input" className="upload-label">
                <span className="upload-icon">📎</span>
                <span className="upload-text">Adjuntar</span>
              </label>
            </div>
          </div>

          <div className="message-input-area">
            <textarea
              value={messageText}
              onChange={(e) => setMessageText(e.target.value)}
              placeholder="Escribe tu mensaje aquí..."
              className="message-textarea"
              rows="3"
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault()
                  if ((selectedFiles.length > 0 || messageText.trim()) && !isSending) {
                    handleSend()
                  }
                }
              }}
            />
          </div>

          {selectedFiles.length > 0 && (
            <div className="selected-files">
              <h3>Archivos seleccionados:</h3>
              {selectedFiles.map((file, index) => (
                <div key={index} className="file-item">
                  <span className="file-name">
                    {file.name}
                  </span>
                  <span className="file-size">
                    {formatFileSize(file.size)}
                  </span>
                  <button
                    className="remove-btn"
                    onClick={() => removeFile(index)}
                  >
                    ✕
                  </button>
                </div>
              ))}
            </div>
          )}

          <button
            className="send-button"
            onClick={handleSend}
            disabled={(selectedFiles.length === 0 && !messageText.trim()) || isSending}
          >
            {isSending ? (
              <>
                <span className="spinner"></span>
                Enviando...
              </>
            ) : (
              <>
                <span>🚀</span>
                Enviar
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  )
}

export default App
