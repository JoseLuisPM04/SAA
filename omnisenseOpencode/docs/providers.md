# Proveedores de modelos en OmniSense

Este proyecto se ha construido con varios proveedores de LLM. La configuración vive en
`opencode.json` (proveedores y modelos) y en el almacén de credenciales de opencode
(`auth.json`). Ninguna clave se guarda en el repositorio.

## Comparativa

| Proveedor | Modelo usado | Ventajas | Límites observados | Uso en este proyecto |
| --- | --- | --- | --- | --- |
| opencode | `opencode/big-pickle` | Agente de código integrado, sin gestionar claves, buen equilibrio razonamiento/velocidad, contexto amplio para editar varios archivos. | Consumo de créditos del proveedor; menos control sobre el modelo exacto. | Modelo por defecto de la sesión: implementación de la web, refactors, depuración y revisión de reglas. |
| Google | Gemini (familia Flash/Pro) | Contexto muy grande y multimodal (texto, imagen, vídeo), buena calidad de razonamiento, capa gratuita para prototipos. | Cuota gratuita limitada; al agotarse hay que esperar o pasar a facturación. | Generación inicial de la aplicación completa y análisis de documentos largos. Se dejó de usar al agotar tokens. |
| Groq | Modelos abiertos servidos en LPU | Latencia muy baja, ideal para iteraciones cortas y comprobaciones rápidas; capa gratuita generosa. | Contexto menor y límites de peticiones por minuto; modelos abiertos, no los propietarios más grandes. | Respuestas rápidas durante el desarrollo (validaciones, snippets, comprobaciones). Se dejó de usar al agotar cuota. |
| Ollama | `qwen2.5-coder:3b` | Ejecución local, privacidad total, coste marginal cero, funciona sin red. | Modelo pequeño: menor razonamiento y contexto; requiere tener Ollama arrancado. | Alternativa local configurada en `opencode.json` (`http://localhost:11434/v1`) para pruebas sin conexión. |

## Por qué varios proveedores

- **Coste y cuota**: Google y Groq ofrecen capas gratuitas que permiten arrancar sin factura; al
  agotarse, opencode/big-pickle mantiene el trabajo sin bloquear el proyecto.
- **Adecuación a la tarea**: contexto largo y multimodal para generar la app; latencia baja para
  bucles cortos; agente integrado para edición multiarchivo; local para privacidad.
- **Resiliencia**: si un proveedor falla o limita el ritmo, se cambia de modelo sin cambiar de
  herramienta ni de flujo de trabajo.

## Configuración

- `opencode.json` declara el proveedor local:
  ```json
  "provider": {
    "ollama": {
      "npm": "@ai-sdk/openai-compatible",
      "options": { "baseURL": "http://localhost:11434/v1" },
      "models": { "qwen2.5-coder:3b": {} }
    }
  }
  ```
- Las credenciales de Google y Groq están en `auth.json` de opencode (fuera del repositorio).
- El modelo activo se elige con `/models` dentro de opencode o con `opencode -m <proveedor>/<modelo>`.

## Conclusión

No hay un único “mejor” proveedor: la combinación permite empezar gratis, iterar rápido y seguir
trabajando cuando una cuota se agota. Para este repositorio, `opencode/big-pickle` es el valor por
defecto por su capacidad de edición autónoma; Google aporta contexto/multimodalidad, Groq velocidad
y Ollama privacidad offline.
