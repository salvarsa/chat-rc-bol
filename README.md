# Chat RC/BOL - Sistema de Gestión de Documentos

Aplicación web moderna y futurista para gestionar y enviar documentos RC (Rate Confirmation) y BOL (Bill of Landing) a través de un webhook de n8n.

## Características

- ✅ Interfaz de chat moderna y futurista
- ✅ Selector de tipo de documento (RC/BOL)
- ✅ Soporte para múltiples archivos (PDF, PNG, JPEG)
- ✅ Vista previa de archivos seleccionados
- ✅ Toggle entre modo Test y Producción
- ✅ Envío al webhook de n8n con FormData
- ✅ Historial de mensajes enviados

## Requisitos

- Node.js 18+ 
- npm o yarn

## Instalación

```bash
cd /home/gama/projects/chat-rc-bol
npm install
```

## Desarrollo

Para iniciar el servidor de desarrollo:

```bash
npm run dev
```

La aplicación estará disponible en `http://localhost:5173`

## Producción

Para construir la aplicación para producción:

```bash
npm run build
```

## Webhooks

La aplicación está configurada para usar los siguientes webhooks:

- **Test**: `http://localhost:5678/webhook-test/1cb70c59-5efc-4485-9992-7f3b3d137125`
- **Producción**: `http://localhost:5678/webhook/1cb70c59-5efc-4485-9992-7f3b3d137125`

Los datos se envían en formato FormData con:
- `documentType`: Tipo de documento (RC o BOL)
- `files`: Archivos adjuntos (múltiples)

## Tecnologías

- React 19
- Vite
- CSS3 con gradientes y animaciones
