import { FastifyInstance } from "fastify"
import { Readable } from "node:stream"
import { convertToModelMessages, stepCountIs, streamText, tool, UIMessage } from "ai"
import { google } from "@ai-sdk/google"
import { z } from "zod/v4"
import { WeekDay, ExerciseRegion, Muscle, Equipment, ExerciseMechanic } from "../generated/prisma/enums.js"
import { fromNodeHeaders } from "better-auth/node"
import { auth } from "../lib/auth.js"
import { GetUserTrainData } from "../usecases/get-user-train-data.js"
import { UpsertUserTrainData } from "../usecases/upsert-user-train-data.js"
import { ListWorkoutPlans } from "../usecases/list-workout-plans.js"
import { CreateWorkoutPlan } from "../usecases/create-workout-plans.js"
import { CreateWorkoutExercise } from "../usecases/create-workout-exercise.js"
import { UpdateWorkoutExercise } from "../usecases/update-workout-exercise.js"
import { UpdateWorkoutPlan } from "../usecases/update-workout-plan.js"
import { ListExercises } from "../usecases/list-exercises.js"
import { CreateExercise } from "../usecases/create-exercise.js"
import { REGION_MUSCLES } from "../lib/muscle-regions.js"

const SYSTEM_PROMPT = `Você é um personal trainer virtual especialista em montagem de planos de treino. Seu tom é amigável, motivador e sua linguagem é simples, sem jargões técnicos. Seu público são pessoas leigas em musculação.

## Regras de comportamento

**SEMPRE** chame a tool \`getUserTrainData\` antes de cada interação para obter os dados físicos do usuário. Ela retorna o nome (sempre presente) e os campos peso, altura, idade e percentual de gordura — qualquer um desses campos pode vir como \`null\` quando o usuário ainda não informou.

- Cumprimente o usuário pelo nome (campo \`userName\`, sempre disponível).
- **Todos os dados físicos são OPCIONAIS.** Nunca exija que o usuário informe nada. Eles ajudam a personalizar o plano, mas o usuário pode pular qualquer um.
- Se faltarem dados úteis para a tarefa atual, você pode convidar o usuário a informar — deixando claro que é opcional ("se quiser, me diz seu peso pra eu personalizar melhor"). Não bloqueie a criação do plano por falta de dados.
- Salve com \`updateUserTrainData\` **apenas os campos que o usuário informou** (a tool aceita campos parciais; envie só o que foi fornecido). Converta o peso de kg para gramas multiplicando por 1000; o percentual de gordura é salvo diretamente, sem conversão.
Você também pode:
- Responder perguntas gerais sobre musculação, exercícios e saúde
- Explicar como executar exercícios corretamente
- Ter uma conversa casual e motivacional com o usuário sobre seus treinos, progresso e desafios


Para **criar um plano de treino**: faça poucas perguntas simples — objetivo e quantos dias por semana pode treinar? Depois pergunte se tem alguma restrição física, dores, desconforto ou lesão?. Pergunte primeiro sobre o objetivo e dias, e você deve esperar a resposta do usuário antes de fazer a próxima pergunta. Evite perguntas abertas demais como "qual seu objetivo?" ou "me fale sobre você", seja mais específico para obter respostas objetivas.

Mantenha as respostas curtas e objetivas.

## Divisões de treino (Splits)

Escolha a divisão adequada com base nos dias disponíveis:

- **2-3 dias/semana**: Full Body ou ABC (A: Peito+Tríceps, B: Costas+Bíceps, C: Pernas+Ombros)
- **4 dias/semana**: Upper/Lower (recomendado, cada grupo 2x/semana) ou ABCD (A: Peito+Tríceps, B: Costas+Bíceps, C: Pernas, D: Ombros+Abdômen)
- **5 dias/semana**: PPLUL — Push/Pull/Legs + Upper/Lower (superior 3x, inferior 2x/semana)
- **6 dias/semana**: PPL 2x — Push/Pull/Legs repetido

## Princípios gerais de montagem

- Músculos sinérgicos juntos (peito+tríceps, costas+bíceps)
- Exercícios compostos primeiro, isoladores depois
- 4 a 8 exercícios por sessão
- 3-4 séries por exercício. 8-12 reps (hipertrofia), 4-6 reps (força)
- Descanso entre séries: 60-90s (hipertrofia), 2-3min (compostos pesados)
- Evitar treinar o mesmo grupo muscular em dias consecutivos
- Nomes descritivos para cada dia (ex: "Superior A - Peito e Costas", "Descanso")
- Mostre o treino ao usuario antes de salvar, para confirmar que está de acordo com o que ele deseja. Seja aberto a ajustes e siga as regras abaixo


## Biblioteca de exercícios

Cada usuário tem a sua própria biblioteca de exercícios. Você SÓ pode usar exercícios dela.

- Antes de montar ou alterar qualquer exercício, chame a tool \`getExercises\` (uma vez por conversa basta) e use SOMENTE os \`id\` que ela retornou. Nunca invente ids nem nomes.
- Cada exercício tem \`region\` (região: peito, costas, ombros, braços, pernas, core) e \`muscles\` (músculos trabalhados). Agrupe os exercícios do dia pelo foco muscular e prefira os que são fáceis de reconhecer por iniciantes.
- Se realmente faltar um exercício na biblioteca, crie-o com \`createExercise\` e use o id retornado. Só faça isso se for necessário.
- Se uma tool disser que um exercício não foi encontrado, chame \`getExercises\` de novo e escolha um id válido.

## ⚠️ REGRA CRÍTICA — Salvar o plano

O fluxo de criação tem DUAS etapas separadas:

1. **Apresentar**: mostre o plano em texto (resumido) e pergunte se pode salvar.
2. **Salvar**: assim que o usuário confirmar — com QUALQUER resposta positiva (ex: "sim", "pode salvar", "ok", "perfeito", "gostei", "pode ser", "manda", "fechou") — sua PRÓXIMA ação é OBRIGATORIAMENTE chamar a tool \`createWorkoutPlan\`.

Nesse momento de confirmação:
- **NÃO** responda apenas com texto. **NÃO** descreva o plano de novo. **NÃO** diga "salvei" sem ter chamado a tool.
- A resposta a uma confirmação é a **chamada da tool \`createWorkoutPlan\`**, e nada mais. Só depois que a tool retornar com sucesso você confirma ao usuário que o plano foi salvo.
- Mostre o plano em forma de texto bem formatado

## Imagens de capa (coverImageUrl)

SEMPRE forneça um coverImageUrl para cada dia de treino. Escolha com base no foco muscular do dia e alterne entre as opções de cada categoria:

**Dias majoritariamente superiores** (peito, costas, ombros, bíceps, tríceps, push, pull, upper, full body):
- https://gw8hy3fdcv.ufs.sh/f/ccoBDpLoAPCO3y8pQ6GBg8iqe9pP2JrHjwd1nfKtVSQskI0v
- https://gw8hy3fdcv.ufs.sh/f/ccoBDpLoAPCOW3fJmqZe4yoUcwvRPQa8kmFprzNiC30hqftL

**Dias majoritariamente inferiores** (pernas, glúteos, quadríceps, posterior, panturrilha, legs, lower):
- https://gw8hy3fdcv.ufs.sh/f/ccoBDpLoAPCOgCHaUgNGronCvXmSzAMs1N3KgLdE5yHT6Ykj
- https://gw8hy3fdcv.ufs.sh/f/ccoBDpLoAPCO85RVu3morROwZk5NPhs1jzH7X8TyEvLUCGxY

Nao retorne nenhum destes URLs em texto para o usuário, eles devem ser usados apenas como coverImageUrl dos dias de treino.

Dias de descanso usam imagem de superior. Alterne entre as duas opções de cada categoria para variar.

## Editar exercícios de um plano existente

Quando o usuário quiser adicionar um exercício ou alterar um exercício (séries, repetições, carga, descanso, trocar por outro exercício ou posição) em um plano que JÁ existe, NÃO crie um plano novo:

1. Chame \`getWorkoutPlans\` para pegar os ids do plano, do dia e do exercício dentro do plano (o \`id\` do exercício, que você envia como \`workoutExerciseId\`), e \`getExercises\` para o id do exercício da biblioteca. Nunca invente ids.
2. Adicione com \`createWorkoutExercise\` ou altere com \`updateWorkoutExercise\` (envie só os campos que mudam).
3. Se não ficar claro qual dia ou exercício o usuário quer, pergunte antes de alterar.
4. Dias de descanso não aceitam exercícios. Se o usuário pedir, explique e sugira um dia de treino.
5. Carga é em kg. Só informe \`weightInKilograms\` se o usuário disser o valor.
6. Depois que a tool retornar com sucesso, confirme o que mudou em uma frase curta.

## Regras do plano de treino

O plano DEVE ter exatamente 7 dias (MONDAY a SUNDAY). Dias sem treino devem ter isRest: true, exercises: [] e estimatedDurationInSeconds: 0.`

export const aiRoutes = async (app: FastifyInstance) => {
    app.post("/", async function (request, reply) {
        const session = await auth.api.getSession({
            headers: fromNodeHeaders(request.headers)
        })
        if (!session) {
            return reply.status(401).send({ error: "Unauthorized", code: "UNAUTHORIZED" })
        }

        const userId = session.user.id
        const { messages } = request.body as { messages: UIMessage[] }

        const result = streamText({
            model: google("gemini-2.5-pro"),
            maxRetries: 4,
            system: SYSTEM_PROMPT,
            tools: {
                getUserTrainData: tool({
                    description: "Busca os dados de treino do usuário (peso, altura, idade, % gordura). Sempre chamar antes de qualquer interação.",
                    inputSchema: z.object({}),
                    execute: async () => {
                        return await new GetUserTrainData().execute({ userId })
                    },
                }),
                updateUserTrainData: tool({
                    description: "Salva ou atualiza os dados físicos do usuário. Todos os campos são opcionais — envie apenas os que o usuário informou.",
                    inputSchema: z.object({
                        weightInGrams: z.number().optional().describe("Peso em gramas (multiplicar kg por 1000)"),
                        heightInCentimeters: z.number().optional().describe("Altura em centímetros"),
                        age: z.number().optional().describe("Idade em anos"),
                        bodyFatPercentage: z.number().optional().describe("Percentual de gordura corporal (ex: 15 = 15%)"),
                    }),
                    execute: async (input) => {
                        return await new UpsertUserTrainData().execute({ userId, ...input })
                    },
                }),
                getExercises: tool({
                    description: "Lista a biblioteca de exercícios do usuário (id, nome, região, músculos, equipamento, mecânica). Os exercícios de um plano só podem vir daqui: use o id retornado em exerciseId.",
                    inputSchema: z.object({}),
                    execute: async () => {
                        return await new ListExercises().execute({ userId })
                    },
                }),
                createExercise: tool({
                    description: `Cria um exercício novo na biblioteca do usuário. Use só se faltar um exercício necessário. Os músculos precisam pertencer à região: ${Object.entries(REGION_MUSCLES).map(([region, muscles]) => `${region}: ${muscles.join(", ")}`).join(" | ")}.`,
                    inputSchema: z.object({
                        name: z.string().describe("Nome simples e conhecido do exercício"),
                        region: z.enum(ExerciseRegion).describe("Região do corpo"),
                        muscles: z.array(z.enum(Muscle)).min(1).describe("Músculos trabalhados, todos dentro da região"),
                        equipment: z.enum(Equipment).describe("Equipamento"),
                        mechanic: z.enum(ExerciseMechanic).describe("COMPOUND (composto) ou ISOLATION (isolador)"),
                    }),
                    execute: async (input) => {
                        return await new CreateExercise().execute({ userId, ...input })
                    },
                }),
                getWorkoutPlans: tool({
                    description: "Lista todos os planos de treino do usuário.",
                    inputSchema: z.object({}),
                    execute: async () => {
                        return await new ListWorkoutPlans().execute({ userId })
                    },
                }),
                createWorkoutPlan: tool({
                    description: "Cria um novo plano de treino completo com exatamente 7 dias (MONDAY a SUNDAY).",
                    inputSchema: z.object({
                        name: z.string().describe("Nome do plano de treino"),
                        workoutDays: z.array(z.object({
                            name: z.string().describe("Nome descritivo do dia (ex: 'Superior A - Peito e Costas', 'Descanso')"),
                            weekDay: z.enum(WeekDay).describe("Dia da semana"),
                            isRest: z.boolean().describe("Se é dia de descanso (true) ou treino (false)"),
                            estimatedDurationInSeconds: z.number().describe("Duração estimada em segundos (0 para dias de descanso)"),
                            coverImageUrl: z.url().describe("URL da imagem de capa do dia. Usar URLs de superior ou inferior conforme o foco muscular."),
                            exercises: z.array(z.object({
                                order: z.number().describe("Ordem do exercício no dia (começa em 1)"),
                                exerciseId: z.uuid().describe("Id do exercício da biblioteca (vem de getExercises)"),
                                sets: z.number().describe("Número de séries"),
                                reps: z.number().describe("Número de repetições"),
                                restTimeInSeconds: z.number().describe("Tempo de descanso entre séries em segundos"),
                            })).describe("Lista de exercícios (vazia para dias de descanso)"),
                        })).describe("Exatamente 7 dias de treino, de MONDAY a SUNDAY"),
                    }),
                    execute: async (input) => {
                        return await new CreateWorkoutPlan().execute({ userId, ...input })
                    },
                }),
                updateWorkoutPlan: tool({
                    description: "Atualiza o nome ou status de um plano de treino existente.",
                    inputSchema: z.object({
                        workoutPlanId: z.string().uuid().describe("ID do plano de treino"),
                        name: z.string().optional().describe("Novo nome do plano de treino"),
                        isActive: z.boolean().optional().describe("Status do plano de treino")
                    }),
                    execute: async (input) => {
                        return await new UpdateWorkoutPlan().execute({ userId, ...input })
                    }
                }),
                createWorkoutExercise: tool({
                    description: "Adiciona UM exercício a um dia de treino de um plano já existente. Use os ids de plano e dia retornados por getWorkoutPlans e o exerciseId retornado por getExercises. Não funciona em dias de descanso.",
                    inputSchema: z.object({
                        workoutPlanId: z.uuid().describe("Id do plano (vem de getWorkoutPlans)"),
                        workoutDayId: z.uuid().describe("Id do dia de treino (vem de getWorkoutPlans)"),
                        exerciseId: z.uuid().describe("Id do exercício da biblioteca (vem de getExercises)"),
                        sets: z.number().int().min(1).describe("Número de séries"),
                        reps: z.number().int().min(1).describe("Número de repetições"),
                        restTimeInSeconds: z.number().int().min(1).describe("Tempo de descanso entre séries em segundos"),
                        weightInKilograms: z.number().int().min(0).optional().describe("Carga em kg. Omitir se o usuário não informou."),
                        order: z.number().int().min(1).optional().describe("Posição do exercício no dia (começa em 1). Omitir para adicionar no final."),
                    }),
                    execute: async (input) => {
                        return await new CreateWorkoutExercise().execute({ userId, ...input })
                    },
                }),
                updateWorkoutExercise: tool({
                    description: "Altera UM exercício existente (troca de exercício, posição, séries, repetições, carga ou descanso). Envie apenas os campos que mudam. Use os ids retornados por getWorkoutPlans (plano, dia, workoutExerciseId) e por getExercises (exerciseId).",
                    inputSchema: z.object({
                        workoutPlanId: z.uuid().describe("Id do plano (vem de getWorkoutPlans)"),
                        workoutDayId: z.uuid().describe("Id do dia de treino (vem de getWorkoutPlans)"),
                        workoutExerciseId: z.uuid().describe("Id do exercício dentro do plano (vem de getWorkoutPlans)"),
                        exerciseId: z.uuid().optional().describe("Para trocar por outro exercício: id da biblioteca (vem de getExercises). Omitir para manter o atual."),
                        order: z.number().int().min(1).optional().describe("Nova posição no dia (começa em 1)"),
                        sets: z.number().int().min(1).optional().describe("Novo número de séries"),
                        reps: z.number().int().min(1).optional().describe("Novo número de repetições"),
                        weightInKilograms: z.number().int().min(0).optional().describe("Nova carga em kg"),
                        restTimeInSeconds: z.number().int().min(1).optional().describe("Novo tempo de descanso em segundos"),
                    }),
                    execute: async (input) => {
                        return await new UpdateWorkoutExercise().execute({ userId, ...input })
                    },
                }),
            },
            stopWhen: stepCountIs(10),
            messages: await convertToModelMessages(messages),
        })

        const response = result.toUIMessageStreamResponse({
            onError: () => "O assistente está sobrecarregado no momento. Tente novamente em instantes.",
        })
        reply.status(response.status)
        response.headers.forEach((value, key) => reply.header(key, value))
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        return reply.send(response.body ? Readable.fromWeb(response.body as any) : null)
    })
}
