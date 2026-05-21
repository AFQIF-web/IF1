export interface CourseConfig {
  id: string;
  name: string;
  level: 'tecnico_integrado' | 'tecnico_subsequente' | 'superior';
  typicalCH: number;
  disciplines: string[];
}

export interface Identification {
  campus: string;
  anoSemestre: string;
  curso: string;
  unidadeCurricular: string;
  professor: string;
  cargaHorariaTotal: number;
  semanas: number;
  aulasTeoricas: number;
  aulasPraticas: number;
  aulasEAD: number;
  cargaHorariaExtensao: string;
}

export interface EvaluationItem {
  etapa: string;
  avaliacao: string;
  instrumento: string;
  dataPrevista: string;
  valorMaximo: number;
}

export interface ClassScheduleItem {
  mes: string;
  periodo: string;
  numAulas: number;
  observacoes: string;
  conteudo: string;
  metodologia: string;
}

export interface References {
  basica: string[];
  complementar: string[];
}

export interface PlanoEnsino {
  id: string;
  numeroPlano: string;
  status: 'Rascunho' | 'Em Análise' | 'Aprovado';
  classeCodigo: string;
  turmaCodigo: string;
  professorNome: string;
  aulasCriadasDesc: string;
  identificacao: Identification;
  ementa: string;
  objetivoGeral: string;
  objetivosEspecificos: string;
  itensAvaliacao: EvaluationItem[];
  detalhamentoAvaliacoes: string;
  recuperacaoAprendizagem: string;
  referencias: References;
  propostaTrabalho: ClassScheduleItem[];
  observacoesUsuario?: string;
  dataCriacao: string;
}
