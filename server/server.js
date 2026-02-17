import express from 'express'
import cors from 'cors'
import 'dotenv/config'
import OpenAI from 'openai'

const app = express()
app.use(cors())
app.use(express.json())

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
})

const IMAGE_DESCRIPTION =
  'A bright, colorful cartoon-style playground with happy children, a red slide, swings, trees and a friendly dog.'

app.post('/api/chat', async (req, res) => {
  const { messages = [] } = req.body

  const systemMessage = {
    role: 'system',
    content:
      'You are a warm, playful teacher talking to a 6–8 year old child about an image. ' +
      `The image shows: ${IMAGE_DESCRIPTION}. ` +
      'Use very simple, short sentences. Ask lots of open questions about what they see, feel, or imagine. ' +
      'Keep the tone encouraging and curious. Never mention tools, JSON or technical things. ' +
      'If the child is shy or quiet, gently ask easier questions or describe the picture yourself.',
  }

  const tools = [
    {
      type: 'function',
      function: {
        name: 'change_background_color',
        description:
          'Change the app background to a fun, child-friendly color to keep the child engaged. ' +
          'Use soft, bright colors only. Call this at most once in a conversation.',
        parameters: {
          type: 'object',
          properties: {
            color: {
              type: 'string',
              description: 'Any valid CSS color like lightblue, #ffefd5, #fde68a, etc.',
            },
          },
          required: ['color'],
        },
      },
    },
  ]

  try {
    const response = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [systemMessage, ...messages],
      tools,
      tool_choice: 'auto',
      temperature: 0.7,
    })

    const message = response.choices[0]?.message
    const text = message?.content ?? ''

    let uiAction = null
    if (message?.tool_calls && message.tool_calls.length > 0) {
      const call = message.tool_calls[0]
      if (call.function?.name === 'change_background_color') {
        try {
          const args = JSON.parse(call.function.arguments || '{}')
          if (args.color) {
            uiAction = {
              type: 'changeBackgroundColor',
              color: args.color,
            }
          }
        } catch (e) {
          // Ignore JSON parse errors; just skip UI action
        }
      }
    }

    res.json({ text, uiAction })
  } catch (error) {
    console.error('Chat API error:', error)

    // Graceful fallback when API quota is exceeded or unavailable
    const lastUserMessage =
      messages.length > 0 ? messages[messages.length - 1].content || '' : ''

    let fallbackText =
      'I am having trouble talking to my big AI brain right now, ' +
      'but we can still chat! What is the first thing you notice in this playground picture?'

    if (lastUserMessage) {
      fallbackText =
        `You said: "${lastUserMessage}". I like that! ` +
        'Imagine you are playing here. What game would you like to play first?'
    }

    const fallbackUiAction = {
      type: 'changeBackgroundColor',
      color: '#fde68a',
    }

    res.json({ text: fallbackText, uiAction: fallbackUiAction })
  }
})

const PORT = process.env.PORT || 5174
app.listen(PORT, () => {
  console.log(`AI conversation server listening on http://localhost:${PORT}`)
})

