import type { Equipment, ExerciseMechanic, ExerciseRegion, Muscle } from "../generated/prisma/enums.js"

// The defaults every user gets a private copy of (see seed-user-exercises.ts).
// `slug` is the stable key of a default: never change one after release, or
// existing users would get a duplicate. Names can be edited by users freely.
// This mirrors the list in the AI system prompt (routes/ai.ts).
export interface DefaultExercise {
    slug: string
    name: string
    region: ExerciseRegion
    muscles: Muscle[]
    equipment: Equipment
    mechanic: ExerciseMechanic
}

export const DEFAULT_EXERCISES: DefaultExercise[] = [
    // Peito
    { slug: "supino-reto", name: "Supino Reto", region: "CHEST", muscles: ["MID_CHEST"], equipment: "BARBELL", mechanic: "COMPOUND" },
    { slug: "supino-inclinado", name: "Supino Inclinado", region: "CHEST", muscles: ["UPPER_CHEST"], equipment: "BARBELL", mechanic: "COMPOUND" },
    { slug: "supino-reto-halteres", name: "Supino Reto com Halteres", region: "CHEST", muscles: ["MID_CHEST"], equipment: "DUMBBELL", mechanic: "COMPOUND" },
    { slug: "crucifixo", name: "Crucifixo", region: "CHEST", muscles: ["MID_CHEST"], equipment: "DUMBBELL", mechanic: "ISOLATION" },
    { slug: "voador", name: "Voador (Peck Deck)", region: "CHEST", muscles: ["MID_CHEST"], equipment: "MACHINE", mechanic: "ISOLATION" },
    { slug: "crossover", name: "Crossover", region: "CHEST", muscles: ["LOWER_CHEST"], equipment: "CABLE", mechanic: "ISOLATION" },
    { slug: "flexao-de-braco", name: "Flexão de Braço", region: "CHEST", muscles: ["MID_CHEST"], equipment: "BODYWEIGHT", mechanic: "COMPOUND" },

    // Costas
    { slug: "puxada-frontal", name: "Puxada Frontal", region: "BACK", muscles: ["LATS"], equipment: "CABLE", mechanic: "COMPOUND" },
    { slug: "puxada-aberta", name: "Puxada Aberta", region: "BACK", muscles: ["LATS"], equipment: "CABLE", mechanic: "COMPOUND" },
    { slug: "remada-curvada", name: "Remada Curvada", region: "BACK", muscles: ["UPPER_BACK", "LATS", "LOWER_BACK"], equipment: "BARBELL", mechanic: "COMPOUND" },
    { slug: "remada-baixa", name: "Remada Baixa", region: "BACK", muscles: ["UPPER_BACK", "LATS"], equipment: "CABLE", mechanic: "COMPOUND" },
    { slug: "remada-unilateral", name: "Remada Unilateral (Serrote)", region: "BACK", muscles: ["LATS", "UPPER_BACK"], equipment: "DUMBBELL", mechanic: "COMPOUND" },
    { slug: "barra-fixa", name: "Barra Fixa", region: "BACK", muscles: ["LATS", "UPPER_BACK"], equipment: "BODYWEIGHT", mechanic: "COMPOUND" },
    { slug: "pulldown", name: "Pulldown", region: "BACK", muscles: ["LATS"], equipment: "CABLE", mechanic: "ISOLATION" },

    // Ombros
    { slug: "desenvolvimento-halteres", name: "Desenvolvimento com Halteres", region: "SHOULDERS", muscles: ["FRONT_DELTS", "SIDE_DELTS"], equipment: "DUMBBELL", mechanic: "COMPOUND" },
    { slug: "desenvolvimento-militar", name: "Desenvolvimento Militar", region: "SHOULDERS", muscles: ["FRONT_DELTS", "SIDE_DELTS"], equipment: "BARBELL", mechanic: "COMPOUND" },
    { slug: "elevacao-lateral", name: "Elevação Lateral", region: "SHOULDERS", muscles: ["SIDE_DELTS"], equipment: "DUMBBELL", mechanic: "ISOLATION" },
    { slug: "elevacao-frontal", name: "Elevação Frontal", region: "SHOULDERS", muscles: ["FRONT_DELTS"], equipment: "DUMBBELL", mechanic: "ISOLATION" },
    { slug: "crucifixo-inverso", name: "Crucifixo Inverso", region: "SHOULDERS", muscles: ["REAR_DELTS"], equipment: "MACHINE", mechanic: "ISOLATION" },
    { slug: "encolhimento", name: "Encolhimento", region: "BACK", muscles: ["TRAPS"], equipment: "DUMBBELL", mechanic: "ISOLATION" },

    // Bíceps
    { slug: "rosca-direta", name: "Rosca Direta", region: "ARMS", muscles: ["BICEPS", "FOREARMS"], equipment: "BARBELL", mechanic: "ISOLATION" },
    { slug: "rosca-alternada", name: "Rosca Alternada", region: "ARMS", muscles: ["BICEPS", "FOREARMS"], equipment: "DUMBBELL", mechanic: "ISOLATION" },
    { slug: "rosca-martelo", name: "Rosca Martelo", region: "ARMS", muscles: ["BICEPS", "FOREARMS"], equipment: "DUMBBELL", mechanic: "ISOLATION" },
    { slug: "rosca-scott", name: "Rosca Scott", region: "ARMS", muscles: ["BICEPS"], equipment: "BARBELL", mechanic: "ISOLATION" },
    { slug: "rosca-concentrada", name: "Rosca Concentrada", region: "ARMS", muscles: ["BICEPS"], equipment: "DUMBBELL", mechanic: "ISOLATION" },

    // Tríceps
    { slug: "triceps-polia", name: "Tríceps na Polia", region: "ARMS", muscles: ["TRICEPS"], equipment: "CABLE", mechanic: "ISOLATION" },
    { slug: "triceps-corda", name: "Tríceps Corda", region: "ARMS", muscles: ["TRICEPS"], equipment: "CABLE", mechanic: "ISOLATION" },
    { slug: "triceps-testa", name: "Tríceps Testa", region: "ARMS", muscles: ["TRICEPS"], equipment: "BARBELL", mechanic: "ISOLATION" },
    { slug: "triceps-frances", name: "Tríceps Francês", region: "ARMS", muscles: ["TRICEPS"], equipment: "DUMBBELL", mechanic: "ISOLATION" },
    { slug: "mergulho-no-banco", name: "Mergulho no Banco", region: "ARMS", muscles: ["TRICEPS"], equipment: "BODYWEIGHT", mechanic: "COMPOUND" },

    // Quadríceps
    { slug: "agachamento-livre", name: "Agachamento Livre", region: "LEGS", muscles: ["QUADS", "GLUTES", "HAMSTRINGS"], equipment: "BARBELL", mechanic: "COMPOUND" },
    { slug: "agachamento-smith", name: "Agachamento no Smith", region: "LEGS", muscles: ["QUADS", "GLUTES"], equipment: "SMITH", mechanic: "COMPOUND" },
    { slug: "leg-press", name: "Leg Press", region: "LEGS", muscles: ["QUADS", "GLUTES", "HAMSTRINGS"], equipment: "MACHINE", mechanic: "COMPOUND" },
    { slug: "cadeira-extensora", name: "Cadeira Extensora", region: "LEGS", muscles: ["QUADS"], equipment: "MACHINE", mechanic: "ISOLATION" },
    { slug: "afundo", name: "Afundo", region: "LEGS", muscles: ["QUADS", "GLUTES", "HAMSTRINGS"], equipment: "DUMBBELL", mechanic: "COMPOUND" },
    { slug: "hack-squat", name: "Hack Squat", region: "LEGS", muscles: ["QUADS", "GLUTES"], equipment: "MACHINE", mechanic: "COMPOUND" },

    // Posterior de coxa
    { slug: "stiff", name: "Stiff", region: "LEGS", muscles: ["HAMSTRINGS", "GLUTES"], equipment: "BARBELL", mechanic: "COMPOUND" },
    { slug: "levantamento-terra-romeno", name: "Levantamento Terra Romeno", region: "LEGS", muscles: ["HAMSTRINGS", "GLUTES"], equipment: "BARBELL", mechanic: "COMPOUND" },
    { slug: "mesa-flexora", name: "Mesa Flexora", region: "LEGS", muscles: ["HAMSTRINGS"], equipment: "MACHINE", mechanic: "ISOLATION" },
    { slug: "cadeira-flexora", name: "Cadeira Flexora", region: "LEGS", muscles: ["HAMSTRINGS"], equipment: "MACHINE", mechanic: "ISOLATION" },

    // Glúteos
    { slug: "elevacao-pelvica", name: "Elevação Pélvica", region: "LEGS", muscles: ["GLUTES", "HAMSTRINGS"], equipment: "BARBELL", mechanic: "COMPOUND" },
    { slug: "agachamento-sumo", name: "Agachamento Sumô", region: "LEGS", muscles: ["GLUTES", "ADDUCTORS", "QUADS"], equipment: "DUMBBELL", mechanic: "COMPOUND" },
    { slug: "cadeira-abdutora", name: "Cadeira Abdutora", region: "LEGS", muscles: ["ABDUCTORS", "GLUTES"], equipment: "MACHINE", mechanic: "ISOLATION" },
    { slug: "coice-na-polia", name: "Coice na Polia", region: "LEGS", muscles: ["GLUTES"], equipment: "CABLE", mechanic: "ISOLATION" },

    // Panturrilha
    { slug: "panturrilha-em-pe", name: "Panturrilha em Pé", region: "LEGS", muscles: ["CALVES"], equipment: "MACHINE", mechanic: "ISOLATION" },
    { slug: "panturrilha-sentado", name: "Panturrilha Sentado", region: "LEGS", muscles: ["CALVES"], equipment: "MACHINE", mechanic: "ISOLATION" },
    { slug: "panturrilha-leg-press", name: "Panturrilha no Leg Press", region: "LEGS", muscles: ["CALVES"], equipment: "MACHINE", mechanic: "ISOLATION" },

    // Abdômen
    { slug: "abdominal-supra", name: "Abdominal Supra", region: "CORE", muscles: ["ABS"], equipment: "BODYWEIGHT", mechanic: "ISOLATION" },
    { slug: "prancha", name: "Prancha", region: "CORE", muscles: ["ABS", "OBLIQUES"], equipment: "BODYWEIGHT", mechanic: "ISOLATION" },
    { slug: "elevacao-de-pernas", name: "Elevação de Pernas", region: "CORE", muscles: ["ABS"], equipment: "BODYWEIGHT", mechanic: "ISOLATION" },
    { slug: "abdominal-maquina", name: "Abdominal na Máquina", region: "CORE", muscles: ["ABS"], equipment: "MACHINE", mechanic: "ISOLATION" },
]
