import express from "express";
import path from "path";
import { GoogleGenAI, Type } from "@google/genai";
import { createServer as createViteServer } from "vite";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json());

// Initialize Gemini SDK with telemetry header requested by guidelines
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      "User-Agent": "aistudio-build",
    },
  },
});

// Custom response Schema to enforce correct types for PlanoEnsino structured JSON
const evaluationItemSchema = {
  type: Type.OBJECT,
  properties: {
    etapa: { type: Type.STRING, description: "Etapa da avaliação, ex: '1º Bimestre (BM1)' ou '2º Bimestre (BM2)'" },
    avaliacao: { type: Type.STRING, description: "Descrição ou nome da avaliação (ex: 'Avaliação contínua e global do primeiro bimestre', 'Recuperação sistemática programada')" },
    instrumento: { type: Type.STRING, description: "Instrumento usado para avaliação, ex: 'Trabalhos', 'Provas Escritas', 'Seminário'" },
    dataPrevista: { type: Type.STRING, description: "Data prevista no formato DD/MM/AAAA" },
    valorMaximo: { type: Type.INTEGER, description: "Valor máximo da nota, geralmente 10" },
  },
  required: ["etapa", "avaliacao", "instrumento", "dataPrevista", "valorMaximo"],
};

const classScheduleItemSchema = {
  type: Type.OBJECT,
  properties: {
    mes: { type: Type.STRING, description: "Nome do mês e número (ex: '8 - Agosto', '9 - Setembro', '10 - Outubro', '11 - Novembro', '12 - Dezembro')" },
    periodo: { type: Type.STRING, description: "Período em dias, ex: '14 a 16', '21 a 21', '28 a 28'" },
    numAulas: { type: Type.INTEGER, description: "Número de aulas ministradas neste período, geralmente 3 ou 6" },
    observacoes: { type: Type.STRING, description: "Observação opcional para datas especiais, ex: 'Sábado Letivo', ou vazio" },
    conteudo: { type: Type.STRING, description: "Conteúdo detalhado a ser desenvolvido nesta aula" },
    metodologia: { type: Type.STRING, description: "Metodologia adotada e recursos, ex: 'Técnicas de Ensino: Aula Expositiva / Dialogada / Prática\\n\\nRecursos de Ensino: Quadro Branco / Canetão / Projetor Multimídia'" },
  },
  required: ["mes", "periodo", "numAulas", "observacoes", "conteudo", "metodologia"],
};

const referencesSchema = {
  type: Type.OBJECT,
  properties: {
    basica: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: "Lista de livros com citações completas padrão ABNT da bibliografia básica.",
    },
    complementar: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: "Lista de livros com citações completas padrão ABNT da bibliografia complementar.",
    },
  },
  required: ["basica", "complementar"],
};

const planoEnsinoSchema = {
  type: Type.OBJECT,
  properties: {
    numeroPlano: { type: Type.STRING, description: "Número aleatório do plano, ex: '#48395'" },
    classeCodigo: { type: Type.STRING, description: "Código oficial da classe para o IFMS (ex: '20252181401AAQ-BEC-1.5_2023AQ - BEC - Administração e EmpreendedorismoA')" },
    turmaCodigo: { type: Type.STRING, description: "Código da turma, ex: '20252181401A'" },
    aulasCriadasDesc: { type: Type.STRING, description: "Carga horária apresentada combinando h/a e h, no formato 'X h/a - Y h' (onde X é o total de horas-aula e Y é a carga horária total em horas relógio, ex: '80 h/a - 60h')" },
    identificacao: {
      type: Type.OBJECT,
      properties: {
        campus: { type: Type.STRING, description: "Sempre 'Campus Aquidauana'" },
        anoSemestre: { type: Type.STRING, description: "Ano e semestre letivo, ex: '2025/2'" },
        curso: { type: Type.STRING, description: "Nome do curso completo no IFMS" },
        unidadeCurricular: { type: Type.STRING, description: "Código e nome da UC, ex: 'AQ - BEC - Administração e Empreendedorismo'" },
        professor: { type: Type.STRING, description: "Nome completo do Professor" },
        cargaHorariaTotal: { type: Type.INTEGER, description: "Carga horária total da disciplina em HORAS RELÓGIO (ex: 45, 60. ATENÇÃO: NÃO CONFUNDA COM HORAS-AULA. Ex: se uma disciplina possui 80 horas-aula letivas, o valor correspondente de HORAS RELÓGIO é 60 h. Geralmente é 45 ou 60)." },
        semanas: { type: Type.INTEGER, description: "Número total de semanas de aula, padrão 20" },
        aulasTeoricas: { type: Type.INTEGER, description: "Número total de aulas teóricas em HORAS-AULA (h/a), ex: 60 ou 80" },
        aulasPraticas: { type: Type.INTEGER, description: "Número total de aulas práticas em HORAS-AULA (h/a). ATENÇÃO: Considere obrigatoriamente 0 por padrão, e mude apenas se houver instrução explícita no campo de observações pedindo aulas práticas, laboratório, etc. Caso contrário, retorne 0." },
        aulasEAD: { type: Type.INTEGER, description: "Número de aulas à distância (EAD) em HORAS-AULA (h/a). Preencher se houver diretriz EAD/distância no PPC ou observações do usuário. Se não houver, preencha com 0." },
        cargaHorariaExtensao: { type: Type.STRING, description: "Carga horária se houver, ou 'Não aplicável' ou número" },
      },
      required: ["campus", "anoSemestre", "curso", "unidadeCurricular", "professor", "cargaHorariaTotal", "semanas", "aulasTeoricas", "aulasPraticas", "aulasEAD", "cargaHorariaExtensao"],
    },
    ementa: { type: Type.STRING, description: "Ementa formal e pedagógica para a disciplina sob o contexto do curso do IFMS Aquidauana" },
    objetivoGeral: { type: Type.STRING, description: "Objetivo Geral claro conectando conceitos com a área do curso" },
    objetivosEspecificos: { type: Type.STRING, description: "Objetivos específicos, separados por ponto e vírgula" },
    itensAvaliacao: {
      type: Type.ARRAY,
      items: evaluationItemSchema,
      description: "Itens de avaliação contínua e recuperação da aprendizagem para os bimestres 1 e 2",
    },
    detalhamentoAvaliacoes: { type: Type.STRING, description: "Texto de detalhamento dos critérios de correção, assiduidade, qualidade de resolução, etc." },
    recuperacaoAprendizagem: { type: Type.STRING, description: "Texto explicando os processos pedagógicos de recuperação de notas para alunos em dificuldades" },
    referencias: referencesSchema,
    propostaTrabalho: {
      type: Type.ARRAY,
      items: classScheduleItemSchema,
      description: "Cronograma de aulas detalhado compreendendo cerca de 15 a 18 períodos representando o semestre todo (com agosto, setembro, outubro, novembro, dezembro)",
    },
  },
  required: [
    "numeroPlano",
    "classeCodigo",
    "turmaCodigo",
    "aulasCriadasDesc",
    "identificacao",
    "ementa",
    "objetivoGeral",
    "objetivosEspecificos",
    "itensAvaliacao",
    "detalhamentoAvaliacoes",
    "recuperacaoAprendizagem",
    "referencias",
    "propostaTrabalho",
  ],
};

// API Endpoint to process and generate teaching plans using Gemini model
app.post("/api/generate-plano", async (req, res) => {
  const { curso, disciplina, observacoes, professor, anoSemestre } = req.body;

  if (!curso || !disciplina) {
    return res.status(400).json({ error: "Curso e Disciplina são obrigatórios." });
  }

  const promptInput = `
Crie um Plano de Ensino oficial do IFMS Campus Aquidauana para a disciplina de Gestão com as seguintes entradas especificadas pelo docente:

- CURSO SELECIONADO: "${curso}"
- DISCIPLINA SELECIONADA: "${disciplina}"
- PROFESSOR RESPONSÁVEL: "${professor || "ANDRÉ FELIPE QUEIROZ"}"
- ANO/SEMESTRE: "${anoSemestre || "2025/2"}"
- OBSERVAÇÕES/DIRETRIZES DO USUÁRIO: "${observacoes || "Nenhuma observação especial registrada."}"

REQUISITOS PEDAGÓGICOS IMPORTANTES DO IFMS:
1. CURSOS DO CAMPUS AQUIDAUANA CONEXÃO:
   Se for para Engenharia Civil: O foco de Gestão é em Gestão Administrativa, Econômica e Financeira de obras, Estudos de Viabilidade, Orçamento Civil e Empreendedorismo de Engenharia. Disciplina comum: "Administração e Empreendedorismo".
   Se for para Sistemas para Internet / Informática: O foco de Gestão é em Metodologias Ágeis, Gestão de Projetos de Software (Scrum/Kanban), Startups Tecnológicas, Business Model Canvas, MVP, Gestão de Equipes e Inovação.
   Se for para Técnico em Edificações: Foco em Orçamento de Obras, Custo de Edificações, Cronograma Físico-Financeiro, Legislação, e Gestão Ambiental/Segurança.
   Se for para Técnico em Administração (PROEJA): Foco em Fundamentos da Teoria da Administração, Planejamento Organizacional, Estrutura das Empresas e Rotinas Organizacionais.

2. A estrutura do cronograma (propostaTrabalho) deve representar um semestre letivo real (ex: de Agosto a Dezembro) contendo datas reais de aulas, divididas por semanas ou agrupamentos de dias compatíveis com a carga horária em horas (geralmente de 45h a 80h).
   Proporcione datas de bimestres bem organizadas.
   Subsidie recursos como Sábados Letivos se desejável ou necessário.

3. Para a Bibliografia (Básica e Complementar), utilize autores clássicos de cada especialidade adequados ao IFMS (ex: Idalberto Chiavenato, Alexander Osterwalder, José Dornelas, Lawrence Gitman, etc.).

4. REGRAS PARA CARGA HORÁRIA E NÚMERO DE AULAS (SISTEMA DE RIGOR MÁXIMO):
   - CARGA HORÁRIA TOTAL ("cargaHorariaTotal"): Considere e preencha sempre o valor correspondente a HORAS RELÓGIO (ex: 60 ou 45). Verifique os dados do PPC.
   - NÚMERO DE AULAS TEÓRICAS, PRÁTICAS E EAD ("aulasTeoricas", "aulasPraticas", "aulasEAD"): Devem expressar sempre as HORAS-AULA (h/a) correspondentes do PPC.
   - CASO SEJA A DISCIPLINA "Administração da Produção e Logística" ou correlata de Produção e Logística, siga exatamente as especificações do PPC do IFMS:
     * Carga Horária Total (Horas Relógio) = 60
     * Semanas Letivas = 20
     * Carga Horária Semanal Letiva = 4 h/a, dividida em 3 h/a presencial (teórica) e 1 h/a à distância (EAD).
     * Portanto, conclui-se: aulasTeoricas = 60 h/a; aulasEAD = 20 h/a; aulasPraticas = 0; cargaHorariaTotal = 60; aulasCriadasDesc = "80 h/a - 60h".
   - REQUISITO ABSOLUTO PARA AULAS PRÁTICAS ("aulasPraticas"): Deve ser OBRIGATORIAMENTE 0 (zero) por padrão. APENAS defina um valor maior que zero se e somente se constar uma instrução de solicitação de aulas práticas explícita no campo OBSERVAÇÕES/DIRETRIZES DO USUÁRIO. Caso contrário, mantenha zerado.
   - REQUISITO ABSOLUTO PARA AULAS EAD ("aulasEAD"): Insira as horas-aula à distância correspondentes ao PPC da disciplina. Se houver provisão de EAD/Semipresencial no PPC (como em Administração da Produção e Logística, que tem 20 h/a EAD), inclua-as. Caso contrário, se o PPC ou observações não apontarem EAD, defina como 0.

Retorne exclusivamente um JSON válido e estritamente aderente ao schema de Plano de Ensino estruturado.
`;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: promptInput,
      config: {
        systemInstruction: `Você é o "Motor Inteligente IFMS", um assistente de inteligência pedagógica especializado no Instituto Federal de Educação, Ciência e Tecnologia de Mato Grosso do Sul (IFMS), especificamente do Campus Aquidauana. Sua responsabilidade é formular planos de ensino completos, ricos, e com extremo rigor técnico-pedagógico para disciplinas de Gestão e Empreendedorismo, em total conformidade com as diretrizes curriculares do campus e os Projetos Pedagógicos de Curso (PPCs). Personalize cada plano gerado com base no nível acadêmico do curso (Técnico Integrado, Técnico Subsequente ou Ensino Superior).`,
        responseMimeType: "application/json",
        responseSchema: planoEnsinoSchema,
        temperature: 0.2, // low temperature for high programmatic consistency
      },
    });

    const textOutput = response.text;
    if (!textOutput) {
      throw new Error("Resposta da Inteligência Artificial vazia ou inválida.");
    }

    const compiledData = JSON.parse(textOutput);

    // Enforce Rule: Practical classes (aulasPraticas) must be filled ONLY if explicitly requested in user observations, otherwise must be 0
    const osbLower = (observacoes || "").toLowerCase();
    const containsPraticaExplicitly = osbLower.includes("pratic") || 
                                      osbLower.includes("prátic") || 
                                      osbLower.includes("laborat") || 
                                      osbLower.includes("oficina") || 
                                      osbLower.includes("campo") ||
                                      osbLower.includes("altera") ||
                                      osbLower.includes("mudan") ||
                                      osbLower.includes("modific");

    if (compiledData && compiledData.identificacao) {
      // Ensure all fields exist and are numbers to prevent calculations issues
      compiledData.identificacao.aulasTeoricas = Number(compiledData.identificacao.aulasTeoricas) || 0;
      compiledData.identificacao.aulasPraticas = Number(compiledData.identificacao.aulasPraticas) || 0;
      compiledData.identificacao.aulasEAD = Number(compiledData.identificacao.aulasEAD) || 0;
      compiledData.identificacao.cargaHorariaTotal = Number(compiledData.identificacao.cargaHorariaTotal) || 0;

      // Force 0 practical lessons if not explicitly asked
      if (!containsPraticaExplicitly && compiledData.identificacao.aulasPraticas > 0) {
        compiledData.identificacao.aulasTeoricas = compiledData.identificacao.aulasTeoricas + compiledData.identificacao.aulasPraticas;
        compiledData.identificacao.aulasPraticas = 0;
      }

      // Check for specific Logistics & Production discipline EAD and workload rules
      const discLower = (disciplina || "").toLowerCase();
      if (discLower.includes("produção") || discLower.includes("producao") || discLower.includes("logística") || discLower.includes("logistica")) {
        compiledData.identificacao.cargaHorariaTotal = 60;
        compiledData.identificacao.aulasEAD = 20;
        if (!containsPraticaExplicitly) {
          compiledData.identificacao.aulasTeoricas = 60;
          compiledData.identificacao.aulasPraticas = 0;
        } else {
          // If practical classes are explicitly requested, respect them, adjusting theoretical accordingly (Presencial total = 60)
          const requestedPrat = compiledData.identificacao.aulasPraticas > 0 ? compiledData.identificacao.aulasPraticas : 20;
          compiledData.identificacao.aulasPraticas = requestedPrat;
          compiledData.identificacao.aulasTeoricas = Math.max(0, 60 - requestedPrat);
        }
        compiledData.aulasCriadasDesc = "80 h/a - 60h";
      }
    }

    res.json(compiledData);
  } catch (err: any) {
    console.error("Erro ao gerar plano pelo Gemini:", err);
    res.status(500).json({
      error: "Falha ao gerar o plano de ensino personalizado.",
      details: err.message,
    });
  }
});

// Configure Vite or Static Serve based on Environment
async function serveApp() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

serveApp();
