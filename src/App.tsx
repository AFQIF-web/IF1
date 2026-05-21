import React, { useState, useEffect } from "react";
import {
  FileText,
  Plus,
  Printer,
  Sparkles,
  Save,
  Trash2,
  Calendar,
  BookOpen,
  User,
  GraduationCap,
  ClipboardList,
  Flame,
  CheckCircle,
  FileCheck,
  ChevronRight,
  AlertCircle,
  Edit2,
  ListRestart,
  PlusCircle,
  Eye,
  Info,
  Download
} from "lucide-react";
import { initialSamples, AVAILABLE_COURSES } from "./samples";
import { PlanoEnsino, ClassScheduleItem, EvaluationItem } from "./types";

export default function App() {
  const [plans, setPlans] = useState<PlanoEnsino[]>([]);
  const [selectedPlanId, setSelectedPlanId] = useState<string>("");
  const [activeTab, setActiveTab] = useState<"builder" | "editor" | "preview">("preview");

  // Form states
  const [selectedCourseId, setSelectedCourseId] = useState<string>("eng_civil");
  const [customCourse, setCustomCourse] = useState<string>("");
  const [selectedDiscipline, setSelectedDiscipline] = useState<string>("Administração e Empreendedorismo");
  const [customDiscipline, setCustomDiscipline] = useState<string>("");
  const [professorName, setProfessorName] = useState<string>("ANDRÉ FELIPE QUEIROZ");
  const [anoSemestre, setAnoSemestre] = useState<string>("2025/2");
  const [observacoes, setObservacoes] = useState<string>("");

  // Loading states
  const [loading, setLoading] = useState<boolean>(false);
  const [loadingStep, setLoadingStep] = useState<string>("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Load plans from localStorage or initial samples
  useEffect(() => {
    const stored = localStorage.getItem("ifms_teaching_plans");
    if (stored) {
      try {
        const parsed = JSON.parse(stored);
        if (parsed && parsed.length > 0) {
          setPlans(parsed);
          setSelectedPlanId(parsed[0].id);
          return;
        }
      } catch (e) {
        console.error("Erro ao ler localStorage", e);
      }
    }
    setPlans(initialSamples);
    setSelectedPlanId(initialSamples[0].id);
  }, []);

  const savePlansToStorage = (updatedPlans: PlanoEnsino[]) => {
    setPlans(updatedPlans);
    localStorage.setItem("ifms_teaching_plans", JSON.stringify(updatedPlans));
  };

  const selectedPlan = plans.find((p) => p.id === selectedPlanId) || plans[0];

  // Helper when user selects a course to prefill standard disciplines
  useEffect(() => {
    const course = AVAILABLE_COURSES.find((c) => c.name === selectedCourseId || c.id === selectedCourseId);
    if (course) {
      setSelectedDiscipline(course.disciplines[0]);
    }
  }, [selectedCourseId]);

  // Loading animation simulation for dynamic pedagogical reassuring messages
  const runLoadingMessages = () => {
    const messages = [
      "Lendo Projeto Pedagógico do Curso (PPC) Escolhido...",
      "Cruzando referências bibliográficas recomendadas (Chiavenato, Osterwalder, etc.)...",
      "Calculando grade de aulas e prevendo feriados / sábados letivos no Campus Aquidauana...",
      "Esboçando ementa de gestão personalizada...",
      "Estruturando metas pedagógicas e critérios mínimos de avaliação...",
      "Redigindo cronograma semestral de aulas para o portal Diário de Classe..."
    ];
    let i = 0;
    setLoadingStep(messages[0]);
    const interval = setInterval(() => {
      i++;
      if (i < messages.length) {
        setLoadingStep(messages[i]);
      } else {
        clearInterval(interval);
      }
    }, 2800);
    return interval;
  };

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg(null);
    const interval = runLoadingMessages();

    // Determine final names to submit
    const finalCourse = selectedCourseId === "outro" ? customCourse : (AVAILABLE_COURSES.find(c => c.id === selectedCourseId)?.name || selectedCourseId);
    const finalDiscipline = selectedDiscipline === "outro" ? customDiscipline : selectedDiscipline;

    try {
      const response = await fetch("/api/generate-plano", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          curso: finalCourse,
          disciplina: finalDiscipline,
          professor: professorName,
          anoSemestre,
          observacoes
        })
      });

      if (!response.ok) {
        throw new Error("Erro na comunicação com a IA emissora. Verifique seus parâmetros.");
      }

      const generatedPlan: Omit<PlanoEnsino, "id" | "dataCriacao" | "status" | "observacoesUsuario"> = await response.json();

      const completePlan: PlanoEnsino = {
        ...generatedPlan,
        id: `plan-${Date.now()}`,
        status: "Aprovado",
        dataCriacao: new Date().toISOString(),
        observacoesUsuario: observacoes
      };

      const newPlansList = [completePlan, ...plans];
      savePlansToStorage(newPlansList);
      setSelectedPlanId(completePlan.id);
      setActiveTab("preview");
    } catch (err: any) {
      console.error(err);
      setErrorMsg(err.message || "Erro desconhecido ao gerar o plano de ensino.");
    } finally {
      clearInterval(interval);
      setLoading(false);
    }
  };

  const handleDelete = (id: string) => {
    if (confirm("Deseja realmente excluir este plano de ensino?")) {
      const updated = plans.filter((p) => p.id !== id);
      savePlansToStorage(updated);
      if (selectedPlanId === id && updated.length > 0) {
        setSelectedPlanId(updated[0].id);
      }
    }
  };

  // Direct editing events
  const updateSelectedField = (fieldPath: string, value: any) => {
    const updated = plans.map((p) => {
      if (p.id === selectedPlanId) {
        const copy = JSON.parse(JSON.stringify(p)); // deep copy
        
        // Simple nested path update for state
        if (fieldPath.includes(".")) {
          const [parent, child] = fieldPath.split(".");
          copy[parent][child] = value;
        } else {
          copy[fieldPath] = value;
        }
        return copy;
      }
      return p;
    });
    savePlansToStorage(updated);
  };

  const updateScheduleItem = (index: number, field: keyof ClassScheduleItem, value: any) => {
    if (!selectedPlan) return;
    const updated = plans.map((p) => {
      if (p.id === selectedPlanId) {
        const copy = JSON.parse(JSON.stringify(p)) as PlanoEnsino;
        copy.propostaTrabalho[index] = {
          ...copy.propostaTrabalho[index],
          [field]: value
        };
        return copy;
      }
      return p;
    });
    savePlansToStorage(updated);
  };

  const updateEvaluationItem = (index: number, field: keyof EvaluationItem, value: any) => {
    if (!selectedPlan) return;
    const updated = plans.map((p) => {
      if (p.id === selectedPlanId) {
        const copy = JSON.parse(JSON.stringify(p)) as PlanoEnsino;
        copy.itensAvaliacao[index] = {
          ...copy.itensAvaliacao[index],
          [field]: value
        };
        return copy;
      }
      return p;
    });
    savePlansToStorage(updated);
  };

  const addScheduleRow = () => {
    if (!selectedPlan) return;
    const updated = plans.map((p) => {
      if (p.id === selectedPlanId) {
        const copy = JSON.parse(JSON.stringify(p)) as PlanoEnsino;
        const lastRow = copy.propostaTrabalho[copy.propostaTrabalho.length - 1];
        const newRow: ClassScheduleItem = {
          mes: lastRow ? lastRow.mes : "8 - Agosto",
          periodo: "Novas datas",
          numAulas: 3,
          observacoes: "",
          conteudo: "Novo conteúdo a ser desenvolvido",
          metodologia: "Técnicas de Ensino: Aula Expositiva / Dialogada / Prática\n\nRecursos de Ensino: Quadro Branco / Canetão / Projetor Multimídia"
        };
        copy.propostaTrabalho.push(newRow);
        return copy;
      }
      return p;
    });
    savePlansToStorage(updated);
  };

  const removeScheduleRow = (index: number) => {
    if (!selectedPlan) return;
    const updated = plans.map((p) => {
      if (p.id === selectedPlanId) {
        const copy = JSON.parse(JSON.stringify(p)) as PlanoEnsino;
        copy.propostaTrabalho.splice(index, 1);
        return copy;
      }
      return p;
    });
    savePlansToStorage(updated);
  };

  const addReference = (type: "basica" | "complementar") => {
    if (!selectedPlan) return;
    const updated = plans.map((p) => {
      if (p.id === selectedPlanId) {
        const copy = JSON.parse(JSON.stringify(p)) as PlanoEnsino;
        copy.referencias[type].push("Nova referência modelo ABNT...");
        return copy;
      }
      return p;
    });
    savePlansToStorage(updated);
  };

  const updateReference = (type: "basica" | "complementar", idx: number, value: string) => {
    if (!selectedPlan) return;
    const updated = plans.map((p) => {
      if (p.id === selectedPlanId) {
        const copy = JSON.parse(JSON.stringify(p)) as PlanoEnsino;
        copy.referencias[type][idx] = value;
        return copy;
      }
      return p;
    });
    savePlansToStorage(updated);
  };

  const removeReference = (type: "basica" | "complementar", idx: number) => {
    if (!selectedPlan) return;
    const updated = plans.map((p) => {
      if (p.id === selectedPlanId) {
        const copy = JSON.parse(JSON.stringify(p)) as PlanoEnsino;
        copy.referencias[type].splice(idx, 1);
        return copy;
      }
      return p;
    });
    savePlansToStorage(updated);
  };

  const [isDownloadingPdf, setIsDownloadingPdf] = useState(false);

  const handleDownloadPDF = async () => {
    if (!selectedPlan) return;
    setIsDownloadingPdf(true);
    try {
      const element = document.getElementById("print-area");
      if (!element) {
        return;
      }
      
      // @ts-ignore
      const html2pdf = (await import("html2pdf.js")).default;
      
      const opt = {
        margin:       [10, 12, 10, 12] as [number, number, number, number],
        filename:     `Plano_de_Ensino_${selectedPlan.identificacao.unidadeCurricular.trim().replace(/\s+/g, "_")}.pdf`,
        image:        { type: "jpeg" as const, quality: 0.98 },
        html2canvas:  { 
          scale: 2, 
          useCORS: true,
          logging: false,
          letterRendering: true
        },
        jsPDF:        { unit: "mm" as const, format: "a4" as const, orientation: "portrait" as const }
      };
      
      await html2pdf().set(opt).from(element).save();
    } catch (error) {
      console.error("Erro ao gerar PDF:", error);
    } finally {
      setIsDownloadingPdf(false);
    }
  };

  const getCourseBadgeColor = (level: string) => {
    switch (level) {
      case "superior":
        return "bg-emerald-100 text-emerald-800 border-emerald-300";
      case "tecnico_integrado":
        return "bg-blue-100 text-blue-800 border-blue-300";
      default:
        return "bg-amber-100 text-amber-800 border-amber-300";
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-800 font-sans flex flex-col no-scrollbar">
      {/* WEB BAR HEADER */}
      <header className="no-print bg-gradient-to-r from-[#005A20] via-[#009639] to-[#80CC28] text-white shadow-md border-b-4 border-[#FFD700] px-4 md:px-8 py-3 flex flex-col md:flex-row justify-between items-center gap-2">
        <div className="flex items-center gap-3">
          {/* Customized Federal Institute Representation (Clean, modern SVG) */}
          <div className="bg-white p-1.5 rounded-md flex items-center justify-center shadow-inner">
            <svg
              className="w-10 h-10"
              viewBox="0 0 100 100"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              {/* Red square */}
              <rect x="15" y="15" width="20" height="20" rx="3" fill="#E31E24" />
              {/* Green balls of IFMS */}
              <circle cx="55" cy="25" r="10" fill="#009639" />
              <circle cx="85" cy="25" r="10" fill="#009639" />
              <circle cx="55" cy="55" r="10" fill="#009639" />
              <circle cx="85" cy="55" r="10" fill="#009639" />
              <circle cx="55" cy="85" r="10" fill="#009639" />
              <circle cx="25" cy="55" r="10" fill="#009639" />
              <circle cx="25" cy="85" r="10" fill="#009639" />
            </svg>
          </div>
          <div>
            <h1 className="text-xl md:text-2xl font-display font-extrabold tracking-tight">
              SaaS Diário IFMS Aquidauana
            </h1>
            <p className="text-xs text-emerald-100 font-medium">
              Motor Inteligente Core • Planos de Ensino de Gestão e Empreendedorismo
            </p>
          </div>
        </div>

        <div className="flex gap-2 items-center text-sm">
          <div className="hidden lg:flex flex-col items-end text-xs mr-2 text-white/90">
            <span>Servidor Ativo: <strong className="text-[#FFD700]">Cloud Run</strong></span>
            <span>Docente conectado: <span className="underline font-mono">and.felipe@ifms.edu.br</span></span>
          </div>
          <button
            onClick={() => {
              setActiveTab("builder");
            }}
            className="bg-white/10 hover:bg-white/25 border border-white/40 transition text-white text-xs px-3 py-2 rounded-lg flex items-center gap-2 font-semibold shadow-sm"
          >
            <Plus className="w-4 h-4 text-[#FFD700]" /> Novo Plano
          </button>
        </div>
      </header>

      {/* WEB DASHBOARD BODY */}
      <div className="flex-1 flex flex-col lg:flex-row no-scrollbar">
        {/* MAIN WORKSPACE CONTENT */}
        <main className="flex-1 p-4 md:p-8 overflow-y-auto max-h-[calc(100vh-64px)] grid grid-cols-1 no-scrollbar bg-slate-50/50">
          
          {/* TABS NAVIGATION */}
          <div className="no-print flex border-b border-slate-200 mb-6 tabs-navigation">
            <button
              onClick={() => setActiveTab("builder")}
              className={`pb-3 px-4 text-sm font-semibold border-b-2 transition flex items-center gap-2 ${
                activeTab === "builder"
                  ? "border-[#009639] text-[#009639]"
                  : "border-transparent text-slate-500 hover:text-slate-700"
              }`}
            >
              <Sparkles className="w-4 h-4" /> Gerador Inteligente
            </button>
            <button
              onClick={() => setActiveTab("editor")}
              className={`pb-3 px-4 text-sm font-semibold border-b-2 transition flex items-center gap-2 ${
                activeTab === "editor"
                  ? "border-[#009639] text-[#009639]"
                  : "border-transparent text-slate-500 hover:text-slate-700"
              }`}
            >
              <Edit2 className="w-4 h-4" /> Editor Interativo
            </button>
            <button
              onClick={() => setActiveTab("preview")}
              className={`pb-3 px-4 text-sm font-semibold border-b-2 transition flex items-center gap-2 ${
                activeTab === "preview"
                  ? "border-[#009639] text-[#009639]"
                  : "border-transparent text-slate-500 hover:text-slate-700"
              }`}
            >
              <Eye className="w-4 h-4" /> Visualizador e Impressão
            </button>
          </div>

          {/* TAB CONTENT: IA GENERATOR FORM */}
          {activeTab === "builder" && (
            <div className="no-print max-w-4xl mx-auto w-full bg-white rounded-xl shadow-xl border border-slate-100 p-6 md:p-8 animate-fade-in">
              <div className="flex items-center gap-2 mb-6">
                <Sparkles className="w-6 h-6 text-emerald-600 animate-pulse" />
                <div>
                  <h2 className="text-xl font-display font-bold text-slate-900">
                    Formular Plano de Ensino com IA
                  </h2>
                  <p className="text-xs text-slate-500">
                    Insira as coordenadas abaixo e o motor irá consultar as bases pedagógicas do IFMS.
                  </p>
                </div>
              </div>

              {errorMsg && (
                <div className="bg-red-50 border-l-4 border-red-500 p-4 rounded-md mb-6 flex gap-3 text-red-900 text-sm">
                  <AlertCircle className="w-5 h-5 text-red-500 shrink-0 mt-0.5" />
                  <div>
                    <h4 className="font-bold">Ocorreu um erro</h4>
                    <p>{errorMsg}</p>
                  </div>
                </div>
              )}

              <form onSubmit={handleGenerate} className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Fixed Campus field */}
                  <div>
                    <label className="block text-xs font-bold text-slate-500 mb-1.5 uppercase tracking-wider">
                      Campus Emissor
                    </label>
                    <input
                      type="text"
                      value="Campus Aquidauana"
                      disabled
                      className="w-full bg-slate-100 border border-slate-200 text-slate-600 rounded-lg py-2.5 px-3.5 text-sm font-medium"
                    />
                  </div>

                  {/* Year Semester Select */}
                  <div>
                    <label className="block text-xs font-bold text-slate-500 mb-1.5 uppercase tracking-wider">
                      Ano / Semestre Letivo
                    </label>
                    <input
                      type="text"
                      placeholder="Ex: 2025/2"
                      value={anoSemestre}
                      onChange={(e) => setAnoSemestre(e.target.value)}
                      required
                      className="w-full bg-slate-50 focus:bg-white border focus:border-[#009639] border-slate-200 rounded-lg py-2.5 px-3.5 text-sm font-medium transition"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* IFMS Aquidauana Available Courses */}
                  <div>
                    <label className="block text-xs font-bold text-slate-500 mb-1.5 uppercase tracking-wider">
                      Curso (IFMS Aquidauana)
                    </label>
                    <select
                      value={selectedCourseId}
                      onChange={(e) => {
                        setSelectedCourseId(e.target.value);
                        if (e.target.value !== "outro") {
                          setCustomCourse("");
                        }
                      }}
                      className="w-full bg-slate-50 focus:bg-white border focus:border-[#009639] border-slate-200 rounded-lg py-2.5 px-3.5 text-sm font-medium transition"
                    >
                      {AVAILABLE_COURSES.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                      <option value="outro">Outro Curso Personalizado...</option>
                    </select>

                    {selectedCourseId === "outro" && (
                      <input
                        type="text"
                        placeholder="Nome do Curso..."
                        value={customCourse}
                        onChange={(e) => setCustomCourse(e.target.value)}
                        required
                        className="mt-2 w-full bg-white focus:ring-1 focus:ring-emerald-500 focus:border-[#009639] border border-slate-200 rounded-lg py-2 px-3 text-sm transition"
                      />
                    )}
                  </div>

                  {/* Discipline Selector based on Course Preset */}
                  <div>
                    <label className="block text-xs font-bold text-slate-500 mb-1.5 uppercase tracking-wider">
                      Disciplina de Gestão / UC
                    </label>
                    <input
                      type="text"
                      placeholder="Ex: Administração e Empreendedorismo"
                      value={selectedDiscipline}
                      onChange={(e) => setSelectedDiscipline(e.target.value)}
                      required
                      className="w-full bg-slate-50 focus:bg-white border focus:border-[#009639] border-slate-200 rounded-lg py-2.5 px-3.5 text-sm font-medium transition"
                    />
                  </div>
                </div>

                {/* Additional Guidelines and user observations inputs */}
                <div>
                  <label className="block text-xs font-bold text-slate-500 mb-1.5 uppercase tracking-wider flex items-center justify-between">
                    <span>Observações & Diretrizes Pedagógicas</span>
                    <span className="text-[10px] text-slate-400 font-normal normal-case">
                      Opcional: datas de provas, ênfase prática, livros específicos, etc.
                    </span>
                  </label>
                  <textarea
                    rows={4}
                    value={observacoes}
                    onChange={(e) => setObservacoes(e.target.value)}
                    placeholder="Ex: 'Configure a avaliação bimestral para Outubro e Dezembro. Adicione metodologias ativas com estudos de caso do cenário de Aquidauana MS. Utilize Chiavenato nas referências básicas e Osterwalder para Canva empresarial.'"
                    className="w-full bg-slate-50 focus:bg-white border focus:border-[#009639] border-slate-200 rounded-lg py-2 px-3.5 text-sm transition"
                  ></textarea>
                </div>

                {/* Submit button */}
                <button
                  type="submit"
                  disabled={loading}
                  className={`w-full bg-gradient-to-r from-[#005A20] to-[#009639] hover:from-[#009639] hover:to-[#80CC28] transition font-display text-white py-3.5 rounded-lg text-sm font-bold shadow-md shadow-emerald-700/10 flex items-center justify-center gap-2 ${
                    loading ? "opacity-90 cursor-not-allowed" : ""
                  }`}
                >
                  <Sparkles className="w-4 h-4 text-[#FFD700]" />
                  Gerar Plano com o Motor Inteligente 🚀
                </button>
              </form>

              {/* LOADING OVERLAY SCREEN */}
              {loading && (
                <div className="fixed inset-0 bg-slate-900/45 backdrop-blur-sm z-50 flex items-center justify-center p-4">
                  <div className="bg-white rounded-xl shadow-2xl border border-slate-100 p-8 max-w-md w-full text-center space-y-4">
                    <div className="relative w-16 h-16 mx-auto">
                      <div className="absolute inset-0 rounded-full border-4 border-emerald-100 border-t-emerald-600 animate-spin"></div>
                      <Sparkles className="w-6 h-6 text-[#FFD700] absolute inset-0 m-auto animate-pulse" />
                    </div>
                    <div className="space-y-1">
                      <h3 className="font-display font-bold text-lg text-slate-900">
                        Processando IA Pedagógica
                      </h3>
                      <p className="text-xs text-slate-500 font-semibold font-mono animate-pulse min-h-[32px] text-emerald-700">
                        {loadingStep}
                      </p>
                    </div>
                    <p className="text-[10px] text-slate-400 pt-3 border-t border-slate-100">
                      O motor está alinhando as diretrizes dos PPCs oficiais de Aquidauana 2025.
                    </p>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB CONTENT: INTERACTIVE CONTENT EDITOR */}
          {activeTab === "editor" && selectedPlan && (
            <div className="no-print max-w-5xl mx-auto w-full bg-white rounded-xl shadow-xl border border-slate-100 p-6 md:p-8 animate-fade-in web-editor">
              <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 pb-4 border-b border-slate-100 mb-6">
                <div>
                  <h2 className="text-lg font-display font-bold text-slate-900 flex items-center gap-2">
                    <Edit2 className="w-5 h-5 text-emerald-600" /> Editor de Conteúdo
                  </h2>
                  <p className="text-xs text-slate-500">
                    Modifique diretamente qualquer texto, referências ou aulas geradas no plano.
                  </p>
                </div>
                <div className="flex items-center gap-2 bg-slate-100 px-3 py-1.5 rounded-lg">
                  <span className="text-xs font-medium text-slate-500">Número do Plano:</span>
                  <input
                    type="text"
                    value={selectedPlan.numeroPlano}
                    onChange={(e) => updateSelectedField("numeroPlano", e.target.value)}
                    className="w-16 bg-white border border-slate-200 text-xs text-center rounded font-bold px-1"
                  />
                </div>
              </div>

              <div className="space-y-6">
                {/* 1. Identification Box */}
                <div className="bg-slate-50 rounded-xl p-4 border border-slate-100">
                  <h3 className="text-sm font-bold text-emerald-800 uppercase tracking-wide mb-3 flex items-center gap-1.5">
                    <Info className="w-4 h-4" /> 01 Identificação
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-[10px] uppercase font-bold text-slate-500 mb-1">
                        Código da Classe
                      </label>
                      <input
                        type="text"
                        value={selectedPlan.classeCodigo}
                        onChange={(e) => updateSelectedField("classeCodigo", e.target.value)}
                        className="w-full bg-white border border-slate-200 rounded p-2 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] uppercase font-bold text-slate-500 mb-1">
                        Código da Turma
                      </label>
                      <input
                        type="text"
                        value={selectedPlan.turmaCodigo}
                        onChange={(e) => updateSelectedField("turmaCodigo", e.target.value)}
                        className="w-full bg-white border border-slate-200 rounded p-2 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] uppercase font-bold text-slate-500 mb-1">
                        Professor(es)
                      </label>
                      <input
                        type="text"
                        value={selectedPlan.identificacao.professor}
                        onChange={(e) => updateSelectedField("identificacao.professor", e.target.value)}
                        className="w-full bg-white border border-slate-200 rounded p-2 text-xs"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-4">
                    <div>
                      <label className="block text-[10px] uppercase font-bold text-slate-500 mb-1">
                        Unidade Curricular
                      </label>
                      <input
                        type="text"
                        value={selectedPlan.identificacao.unidadeCurricular}
                        onChange={(e) => updateSelectedField("identificacao.unidadeCurricular", e.target.value)}
                        className="w-full bg-white border border-slate-200 rounded p-2 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] uppercase font-bold text-slate-500 mb-1">
                        Carga Horária (UC) - Horas Relógio (h)
                      </label>
                      <input
                        type="number"
                        value={selectedPlan.identificacao.cargaHorariaTotal}
                        onChange={(e) => updateSelectedField("identificacao.cargaHorariaTotal", parseInt(e.target.value) || 0)}
                        className="w-full bg-white border border-slate-200 rounded p-2 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] uppercase font-bold text-slate-500 mb-1">
                        Carga Horária Semanal Letiva (Ex: '80 h/a - 60h')
                      </label>
                      <input
                        type="text"
                        value={selectedPlan.aulasCriadasDesc}
                        onChange={(e) => updateSelectedField("aulasCriadasDesc", e.target.value)}
                        className="w-full bg-white border border-slate-200 rounded p-2 text-xs"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-4 border-t border-slate-100 pt-4">
                    <div>
                      <label className="block text-[10px] uppercase font-bold text-slate-500 mb-1">
                        Nº de semanas
                      </label>
                      <input
                        type="number"
                        value={selectedPlan.identificacao.semanas ?? 20}
                        onChange={(e) => updateSelectedField("identificacao.semanas", parseInt(e.target.value) || 0)}
                        className="w-full bg-white border border-slate-200 rounded p-2 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] uppercase font-bold text-slate-500 mb-1">
                        Nº total de aulas teóricas (h/a)
                      </label>
                      <input
                        type="number"
                        value={selectedPlan.identificacao.aulasTeoricas ?? 0}
                        onChange={(e) => updateSelectedField("identificacao.aulasTeoricas", parseInt(e.target.value) || 0)}
                        className="w-full bg-white border border-slate-200 rounded p-2 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] uppercase font-bold text-slate-500 mb-1">
                        Nº total de aulas práticas (h/a)
                      </label>
                      <input
                        type="number"
                        value={selectedPlan.identificacao.aulasPraticas ?? 0}
                        onChange={(e) => updateSelectedField("identificacao.aulasPraticas", parseInt(e.target.value) || 0)}
                        className="w-full bg-white border border-slate-200 rounded p-2 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] uppercase font-bold text-slate-500 mb-1">
                        Nº de aulas EAD (h/a)
                      </label>
                      <input
                        type="number"
                        value={selectedPlan.identificacao.aulasEAD ?? 0}
                        onChange={(e) => updateSelectedField("identificacao.aulasEAD", parseInt(e.target.value) || 0)}
                        className="w-full bg-white border border-slate-200 rounded p-2 text-xs"
                      />
                    </div>
                  </div>
                </div>

                {/* 2. Ementa e Objetivos */}
                <div className="grid grid-cols-1 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-500 mb-1 uppercase tracking-wide">
                      02 Ementa da Unidade Curricular
                    </label>
                    <textarea
                      rows={4}
                      value={selectedPlan.ementa}
                      onChange={(e) => updateSelectedField("ementa", e.target.value)}
                      className="w-full bg-white focus:border-emerald-600 border border-slate-200 rounded-lg p-3 text-xs"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-500 mb-1 uppercase tracking-wide">
                      03 Objetivo Geral da Unidade Curricular
                    </label>
                    <textarea
                      rows={3}
                      value={selectedPlan.objetivoGeral}
                      onChange={(e) => updateSelectedField("objetivoGeral", e.target.value)}
                      className="w-full bg-white focus:border-emerald-600 border border-slate-200 rounded-lg p-3 text-xs"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-500 mb-1 uppercase tracking-wide">
                      04 Objetivos Específicos
                    </label>
                    <textarea
                      rows={3}
                      value={selectedPlan.objetivosEspecificos}
                      onChange={(e) => updateSelectedField("objetivosEspecificos", e.target.value)}
                      className="w-full bg-white focus:border-emerald-600 border border-slate-200 rounded-lg p-3 text-xs"
                    />
                  </div>
                </div>

                {/* 3. Avaliação da Aprendizagem */}
                <div>
                  <h3 className="text-xs font-bold text-slate-500 mb-2 uppercase tracking-wide">
                    05 Avaliação da Aprendizagem (Etapas do Bimestre)
                  </h3>
                  <div className="overflow-x-auto border border-slate-200 rounded-lg">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="bg-slate-100 border-b border-slate-200">
                          <th className="p-2 font-bold text-slate-600 w-1/4">Etapa</th>
                          <th className="p-2 font-bold text-slate-600 w-1/3">Avaliação</th>
                          <th className="p-2 font-bold text-slate-600">Instrumento</th>
                          <th className="p-2 font-bold text-slate-600 w-28">Data Prevista</th>
                          <th className="p-2 font-bold text-slate-600 w-20">Valor Max</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {selectedPlan.itensAvaliacao.map((it, idx) => (
                          <tr key={idx}>
                            <td className="p-2">
                              <input
                                type="text"
                                value={it.etapa}
                                onChange={(e) => updateEvaluationItem(idx, "etapa", e.target.value)}
                                className="w-full bg-slate-50 hover:bg-white border hover:border-emerald-500 border-transparent rounded p-1 text-xs"
                              />
                            </td>
                            <td className="p-2">
                              <input
                                type="text"
                                value={it.avaliacao}
                                onChange={(e) => updateEvaluationItem(idx, "avaliacao", e.target.value)}
                                className="w-full bg-slate-50 hover:bg-white border hover:border-emerald-500 border-transparent rounded p-1 text-xs"
                              />
                            </td>
                            <td className="p-2">
                              <input
                                type="text"
                                value={it.instrumento}
                                onChange={(e) => updateEvaluationItem(idx, "instrumento", e.target.value)}
                                className="w-full bg-slate-50 hover:bg-white border hover:border-emerald-500 border-transparent rounded p-1 text-xs"
                              />
                            </td>
                            <td className="p-2">
                              <input
                                type="text"
                                value={it.dataPrevista}
                                onChange={(e) => updateEvaluationItem(idx, "dataPrevista", e.target.value)}
                                className="w-full bg-slate-50 hover:bg-white border hover:border-emerald-500 border-transparent rounded p-1 text-xs text-center"
                              />
                            </td>
                            <td className="p-2">
                              <input
                                type="number"
                                value={it.valorMaximo}
                                onChange={(e) => updateEvaluationItem(idx, "valorMaximo", parseInt(e.target.value) || 0)}
                                className="w-full bg-slate-50 hover:bg-white border hover:border-emerald-500 border-transparent rounded p-1 text-xs text-center"
                              />
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
                    <div>
                      <label className="block text-[10px] uppercase font-bold text-slate-500 mb-1">
                        Observações/Detalhamento das Avaliações
                      </label>
                      <textarea
                        rows={2}
                        value={selectedPlan.detalhamentoAvaliacoes}
                        onChange={(e) => updateSelectedField("detalhamentoAvaliacoes", e.target.value)}
                        className="w-full bg-white border border-slate-200 rounded p-2 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] uppercase font-bold text-slate-500 mb-1">
                        06 Recuperação da Aprendizagem
                      </label>
                      <textarea
                        rows={2}
                        value={selectedPlan.recuperacaoAprendizagem}
                        onChange={(e) => updateSelectedField("recuperacaoAprendizagem", e.target.value)}
                        className="w-full bg-white border border-slate-200 rounded p-2 text-xs"
                      />
                    </div>
                  </div>
                </div>

                {/* 4. Bibliografia */}
                <div>
                  <h3 className="text-xs font-bold text-slate-500 mb-2 uppercase tracking-wide">
                    07 Referências Recomendadas (Modelos ABNT)
                  </h3>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* Bibliografia básica */}
                    <div className="border border-slate-200 rounded-lg p-3">
                      <div className="flex justify-between items-center mb-2">
                        <span className="text-xs font-bold text-emerald-800">Bibliografia Básica</span>
                        <button
                          onClick={() => addReference("basica")}
                          className="text-[10px] bg-emerald-50 hover:bg-emerald-100 text-emerald-700 px-2 py-1 rounded font-bold"
                        >
                          + Adicionar Livre
                        </button>
                      </div>
                      <div className="space-y-2">
                        {selectedPlan.referencias.basica.map((ref, i) => (
                          <div key={i} className="flex gap-1 items-center">
                            <input
                              type="text"
                              value={ref}
                              onChange={(e) => updateReference("basica", i, e.target.value)}
                              className="w-full bg-slate-50 focus:bg-white border rounded p-1.5 text-[10px]"
                            />
                            <button
                              onClick={() => removeReference("basica", i)}
                              className="text-red-500 hover:bg-red-50 p-1 rounded"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Bibliografia complementar */}
                    <div className="border border-slate-200 rounded-lg p-3">
                      <div className="flex justify-between items-center mb-2">
                        <span className="text-xs font-bold text-slate-700">Bibliografia Complementar</span>
                        <button
                          onClick={() => addReference("complementar")}
                          className="text-[10px] bg-slate-100 hover:bg-slate-200 text-slate-700 px-2 py-1 rounded font-bold"
                        >
                          + Adicionar Livre
                        </button>
                      </div>
                      <div className="space-y-2">
                        {selectedPlan.referencias.complementar.map((ref, i) => (
                          <div key={i} className="flex gap-1 items-center">
                            <input
                              type="text"
                              value={ref}
                              onChange={(e) => updateReference("complementar", i, e.target.value)}
                              className="w-full bg-slate-50 focus:bg-white border rounded p-1.5 text-[10px]"
                            />
                            <button
                              onClick={() => removeReference("complementar", i)}
                              className="text-red-500 hover:bg-red-50 p-1 rounded"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>

                {/* 5. Cronograma Proposta de Trabalho */}
                <div>
                  <div className="flex justify-between items-center mb-2">
                    <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wide">
                      08 Detalhamento da Proposta de Trabalho (Cronograma Semestral)
                    </h3>
                    <button
                      onClick={addScheduleRow}
                      className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs px-3 py-1 rounded flex items-center gap-1 font-semibold transition"
                    >
                      <Plus className="w-3.5 h-3.5" /> Inserir Período de Aula
                    </button>
                  </div>

                  <div className="overflow-x-auto border border-slate-200 rounded-lg">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="bg-slate-100 border-b border-slate-200 text-slate-600 font-bold">
                          <th className="p-2 w-28">Mês</th>
                          <th className="p-2 w-24 text-center">Período</th>
                          <th className="p-2 w-16 text-center">Nº Aulas</th>
                          <th className="p-2 w-40">Observações</th>
                          <th className="p-2">Conteúdo Desenvolvido</th>
                          <th className="p-2 w-48">Metodologia</th>
                          <th className="p-2 w-10"></th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {selectedPlan.propostaTrabalho.map((row, i) => (
                          <tr key={i} className="align-top hover:bg-slate-50/50">
                            <td className="p-1.5">
                              <input
                                type="text"
                                value={row.mes}
                                onChange={(e) => updateScheduleItem(i, "mes", e.target.value)}
                                className="w-full bg-white border border-slate-200 rounded p-1 text-xs"
                              />
                            </td>
                            <td className="p-1.5 text-center">
                              <input
                                type="text"
                                value={row.periodo}
                                onChange={(e) => updateScheduleItem(i, "periodo", e.target.value)}
                                className="w-full bg-white border border-slate-200 rounded p-1 text-xs text-center"
                              />
                            </td>
                            <td className="p-1.5 text-center">
                              <input
                                type="number"
                                value={row.numAulas}
                                onChange={(e) => updateScheduleItem(i, "numAulas", parseInt(e.target.value) || 0)}
                                className="w-full bg-white border border-slate-200 rounded p-1 text-xs text-center"
                              />
                            </td>
                            <td className="p-1.5">
                              <input
                                type="text"
                                value={row.observacoes}
                                onChange={(e) => updateScheduleItem(i, "observacoes", e.target.value)}
                                className="w-full bg-white border border-slate-200 rounded p-1 text-xs"
                                placeholder="Geralmente vazio ou data com Sábado letivo"
                              />
                            </td>
                            <td className="p-1.5">
                              <textarea
                                value={row.conteudo}
                                rows={2}
                                onChange={(e) => updateScheduleItem(i, "conteudo", e.target.value)}
                                className="w-full bg-white border border-slate-200 rounded p-1 text-xs resize-y"
                              />
                            </td>
                            <td className="p-1.5">
                              <textarea
                                value={row.metodologia}
                                rows={2}
                                onChange={(e) => updateScheduleItem(i, "metodologia", e.target.value)}
                                className="w-full bg-white border border-slate-200 rounded p-1 text-xs resize-y"
                              />
                            </td>
                            <td className="p-1.5 align-middle text-center">
                              <button
                                onClick={() => removeScheduleRow(i)}
                                className="text-red-500 hover:bg-red-50 p-1.5 rounded transition"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>

              <div className="flex justify-end gap-3 mt-8 pt-4 border-t border-slate-100">
                <button
                  onClick={() => {
                    setActiveTab("preview");
                  }}
                  className="bg-slate-900 text-white hover:bg-slate-800 transition px-5 py-2.5 rounded-lg font-bold text-xs flex items-center gap-1.5 shadow"
                >
                  <Eye className="w-4 h-4" /> Ver Visualização PDF
                </button>
              </div>
            </div>
          )}

          {/* TAB CONTENT: VISUALIZER / DIÁRIO DE CLASSE (PRINT PDF PREVIEW) */}
          {activeTab === "preview" && selectedPlan && (
            <div className="w-full flex flex-col gap-6 items-center">
              {/* Actions Header for Web only */}
              <div className="no-print w-full max-w-5xl bg-emerald-50 border border-emerald-200 hover:border-emerald-300 transition py-3 px-5 rounded-xl flex flex-col sm:flex-row justify-between items-center gap-3">
                <div className="flex gap-2.5 items-center">
                  <div className="p-2 bg-[#009639] text-white rounded-lg">
                    <FileCheck className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-800 text-sm">
                      Plano de Ensino #{selectedPlan.numeroPlano} • Pronto para Emissão
                    </h3>
                    <p className="text-xs text-slate-500">
                      Este plano estrito utiliza as fontes e ABNT oficiais do Campus Aquidauana.
                    </p>
                  </div>
                </div>

                <div className="flex gap-2 w-full sm:w-auto">
                  <button
                    onClick={() => setActiveTab("editor")}
                    className="bg-white border border-slate-200 hover:bg-slate-50 transition font-bold text-xs text-slate-700 py-2.5 px-4 rounded-lg flex-1 sm:flex-none flex items-center justify-center gap-1.5"
                  >
                    <Edit2 className="w-3.5 h-3.5 text-emerald-600" /> Editar Conteúdo
                  </button>
                  <button
                    onClick={handleDownloadPDF}
                    disabled={isDownloadingPdf}
                    className="bg-[#009639] hover:bg-[#005A20] disabled:bg-emerald-700/50 font-sans font-bold text-xs text-white py-2.5 px-4 rounded-lg flex-1 sm:flex-none flex items-center justify-center gap-1.5 shadow-md shadow-emerald-700/10 transition"
                  >
                    {isDownloadingPdf ? (
                      <>
                        <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
                        Gerando PDF...
                      </>
                    ) : (
                      <>
                        <Download className="w-4 h-4 text-[#FFD700]" /> Baixar em PDF 📥
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* SHEET WRAPPER FOR PDF SIMULATION */}
              <div id="print-area" className="print-area w-full max-w-[210mm] min-h-[297mm] bg-white rounded-lg shadow-2xl p-6 md:p-12 border border-slate-200 relative text-[11px] leading-relaxed select-text font-sans">
                
                {/* SECTION 1: HEADER LOGOS & TITLES */}
                <div className="flex justify-between items-center pb-3 border-b-2 border-slate-800 mb-4 gap-4">
                  <div className="flex items-center gap-4">
                    {/* Simplified Federative Coat representation */}
                    <div className="w-12 h-12 flex items-center justify-center shrink-0 border border-slate-300 p-0.5 rounded">
                      <svg viewBox="0 0 100 100" className="w-11 h-11 text-amber-500" fill="currentColor">
                        <circle cx="50" cy="50" r="40" stroke="#043c1c" strokeWidth="5" fill="#fbc42c"></circle>
                        <polygon points="50,15 58,35 80,35 62,48 68,70 50,56 32,70 38,48 20,35 42,35" fill="#043c1c"></polygon>
                      </svg>
                    </div>

                    <div className="text-left">
                      <h4 className="font-sans font-extrabold text-slate-900 text-[10px] tracking-wide uppercase">
                        MINISTÉRIO DA EDUCAÇÃO
                      </h4>
                      <p className="text-[9px] text-slate-600 font-semibold uppercase leading-none">
                        Secretaria de Educação Profissional e Tecnológica
                      </p>
                      <p className="text-[9px] text-slate-700 font-bold uppercase leading-tight">
                        Instituto Federal de Educação, Ciência e Tecnologia de Mato Grosso do Sul
                      </p>
                    </div>
                  </div>

                  {/* Official IFMS Right Logo */}
                  <div className="flex items-center gap-1 shrink-0 border-l border-slate-300 pl-3">
                    <div className="flex flex-col items-end">
                      <span className="font-display font-extrabold text-[#009639] text-xs leading-none">
                        INSTITUTO
                      </span>
                      <span className="font-display font-extrabold text-slate-800 text-xs leading-none">
                        FEDERAL
                      </span>
                      <span className="text-[7.5px] font-bold text-slate-500 uppercase tracking-widest leading-none">
                        Mato Grosso do Sul
                      </span>
                    </div>
                    {/* The iconic IF Green Marks & Red Square representation */}
                    <div className="w-6 h-6 flex flex-wrap gap-[1px] justify-center items-center">
                      <div className="w-[6px] h-[6px] rounded-sm bg-[#E31E24]" />
                      <div className="w-[6px] h-[6px] rounded-full bg-[#009639]" />
                      <div className="w-[6px] h-[6px] rounded-full bg-[#009639]" />
                      <div className="w-[6px] h-[6px] rounded-full bg-[#009639]" />
                      <div className="w-[6px] h-[6px] rounded-full bg-[#009639]" />
                      <div className="w-[6px] h-[6px] rounded-full bg-[#009639]" />
                    </div>
                  </div>
                </div>

                {/* MAIN DOCUMENT TITLE */}
                <div className="text-left mb-4">
                  <h2 className="text-slate-900 font-display font-extrabold text-lg flex items-center gap-1 tracking-tight">
                    Diário de Classe
                  </h2>
                </div>

                {/* UPPER DIÁRIO METADATA TABLE */}
                <div className="grid grid-cols-12 border border-slate-300 mb-6 rounded-sm divide-x divide-slate-300 divide-y divide-slate-300 text-slate-700">
                  <div className="col-span-12 md:col-span-5 p-2 flex flex-col justify-between">
                    <span className="text-[8.5px] font-bold text-slate-500 uppercase leading-none">Classe:</span>
                    <span className="font-mono text-[9px] font-bold text-slate-800 leading-normal line-clamp-2 mt-1 break-words">
                      {selectedPlan.classeCodigo}
                    </span>
                  </div>
                  <div className="col-span-12 md:col-span-5 p-2 flex flex-col justify-between">
                    <span className="text-[8.5px] font-bold text-slate-500 uppercase leading-none">Unidade Curricular (Código) - CH:</span>
                    <span className="font-mono text-[9px] font-bold text-slate-800 leading-normal mt-1">
                      {selectedPlan.identificacao.unidadeCurricular}
                    </span>
                  </div>
                  <div className="col-span-12 md:col-span-2 p-2 flex flex-col justify-between">
                    <span className="text-[8.5px] font-bold text-slate-500 uppercase leading-none">Turma:</span>
                    <span className="font-mono text-[9px] font-bold text-slate-800 leading-normal mt-1">
                      {selectedPlan.turmaCodigo}
                    </span>
                  </div>

                  <div className="col-span-12 md:col-span-4 p-2 flex flex-col justify-between">
                    <span className="text-[8.5px] font-bold text-slate-500 uppercase leading-none">Professor(es):</span>
                    <span className="font-mono text-[9px] font-bold text-slate-800 leading-normal uppercase mt-1">
                      {selectedPlan.identificacao.professor}
                    </span>
                  </div>
                  <div className="col-span-12 md:col-span-5 p-2 flex flex-col justify-between">
                    <span className="text-[8.5px] font-bold text-slate-500 uppercase leading-none">Curso:</span>
                    <span className="font-mono text-[9px] font-bold text-slate-800 leading-normal mt-1">
                      {selectedPlan.identificacao.curso}
                    </span>
                  </div>
                  <div className="col-span-12 md:col-span-3 p-2 flex flex-col justify-between">
                    <span className="text-[8.5px] font-bold text-slate-500 uppercase leading-none">Aulas Normais Criadas:</span>
                    <span className="font-mono text-[9px] font-bold text-slate-800 leading-normal mt-1">
                      {selectedPlan.aulasCriadasDesc}
                    </span>
                  </div>
                </div>

                {/* TEACHING PLAN METRICS HEADER */}
                <div className="mb-4">
                  <h3 className="text-slate-800 font-extrabold text-sm border-b-2 border-slate-300 pb-1 mb-2">
                    Plano de Ensino #{selectedPlan.numeroPlano} (Aprovado)
                  </h3>
                </div>

                {/* 01 IDENTIFICAÇÃO GRID */}
                <div className="mb-4 print-card">
                  <div className="bg-slate-100 px-3 py-1 font-bold text-slate-800 border border-slate-300 uppercase tracking-wide text-[9.5px]">
                    01 Identificação
                  </div>
                  <div className="grid grid-cols-12 border-x border-b border-slate-300 divide-x divide-slate-300 divide-y divide-slate-300 text-slate-700">
                    <div className="col-span-12 md:col-span-7 p-2 flex flex-col">
                      <span className="text-[8px] font-bold text-slate-500 uppercase">CAMPUS:</span>
                      <span className="font-bold text-slate-800 text-[10px]">{selectedPlan.identificacao.campus}</span>
                    </div>
                    <div className="col-span-12 md:col-span-5 p-2 flex flex-col">
                      <span className="text-[8px] font-bold text-slate-500 uppercase">ANO/SEMESTRE:</span>
                      <span className="font-bold text-slate-800 text-[10px]">{selectedPlan.identificacao.anoSemestre}</span>
                    </div>

                    <div className="col-span-12 md:col-span-7 p-2 flex flex-col">
                      <span className="text-[8px] font-bold text-slate-500 uppercase">CURSO:</span>
                      <span className="font-bold text-slate-800 text-[10px]">{selectedPlan.identificacao.curso}</span>
                    </div>
                    <div className="col-span-12 md:col-span-5 p-2 flex flex-col">
                      <span className="text-[8px] font-bold text-slate-500 uppercase">UNIDADE CURRICULAR (UC):</span>
                      <span className="font-bold text-slate-800 text-[10px]">{selectedPlan.identificacao.unidadeCurricular}</span>
                    </div>

                    <div className="col-span-12 p-2 flex flex-col">
                      <span className="text-[8px] font-bold text-slate-500 uppercase">PROFESSOR(ES):</span>
                      <span className="font-bold text-slate-800 text-[10px] uppercase">{selectedPlan.identificacao.professor}</span>
                    </div>

                    <div className="col-span-12 md:col-span-7 p-2">
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <span className="block text-[8px] font-bold text-slate-500 uppercase">Carga horária total da UC:</span>
                          <span className="font-bold text-slate-800">{selectedPlan.identificacao.cargaHorariaTotal} h</span>
                        </div>
                        <div>
                          <span className="block text-[8px] font-bold text-slate-500 uppercase">Nº de semanas:</span>
                          <span className="font-bold text-slate-800">{selectedPlan.identificacao.semanas} semanas</span>
                        </div>
                      </div>
                    </div>
                    <div className="col-span-12 md:col-span-5 p-2">
                      <div className="grid grid-cols-3 gap-2">
                        <div>
                          <span className="block text-[8px] font-bold text-slate-500 uppercase">Nº total de aulas teóricas (h/a):</span>
                          <span className="font-bold text-slate-800 text-[9.5px]">{selectedPlan.identificacao.aulasTeoricas} h/a</span>
                        </div>
                        <div>
                          <span className="block text-[8px] font-bold text-slate-500 uppercase">Nº total de aulas práticas (h/a):</span>
                          <span className="font-bold text-slate-800 text-[9.5px]">{selectedPlan.identificacao.aulasPraticas} h/a</span>
                        </div>
                        <div>
                          <span className="block text-[8px] font-bold text-slate-500 uppercase">Nº de aulas EAD (h/a):</span>
                          <span className="font-bold text-slate-800 text-[9.5px]">{selectedPlan.identificacao.aulasEAD ?? 0} h/a</span>
                        </div>
                      </div>
                    </div>

                    <div className="col-span-12 p-2">
                      <span className="block text-[8px] font-bold text-slate-500 uppercase">Carga horária de Extensão:</span>
                      <span className="font-bold text-slate-800">{selectedPlan.identificacao.cargaHorariaExtensao}</span>
                    </div>
                  </div>
                </div>

                {/* 02 EMENTA */}
                <div className="mb-4 print-card">
                  <div className="bg-slate-100 px-3 py-1 font-bold text-slate-800 border border-slate-300 uppercase tracking-wide text-[9.5px]">
                    02 Ementa
                  </div>
                  <div className="border-x border-b border-slate-300 p-3 bg-white text-slate-700 text-justify text-[9.5px] leading-relaxed">
                    {selectedPlan.ementa}
                  </div>
                </div>

                {/* 03 OBJETIVO GERAL */}
                <div className="mb-4 print-card">
                  <div className="bg-slate-100 px-3 py-1 font-bold text-slate-800 border border-slate-300 uppercase tracking-wide text-[9.5px]">
                    03 Objetivo Geral da Unidade Curricular
                  </div>
                  <div className="border-x border-b border-slate-300 p-3 bg-white text-slate-700 text-justify text-[9.5px] leading-relaxed">
                    {selectedPlan.objetivoGeral}
                  </div>
                </div>

                {/* 04 OBJETIVOS ESPECÍFICOS */}
                <div className="mb-4 print-card">
                  <div className="bg-slate-100 px-3 py-1 font-bold text-slate-800 border border-slate-300 uppercase tracking-wide text-[9.5px]">
                    04 Objetivos Específicos da Unidade Curricular
                  </div>
                  <div className="border-x border-b border-slate-300 p-3 bg-white text-slate-700 text-justify text-[9.5px] leading-relaxed">
                    {selectedPlan.objetivosEspecificos}
                  </div>
                </div>

                {/* 05 AVALIAÇÃO DA APRENDIZAGEM */}
                <div className="mb-4 print-card">
                  <div className="bg-slate-100 px-3 py-1 font-bold text-slate-800 border border-slate-300 uppercase tracking-wide text-[9.5px]">
                    05 Avaliação da Aprendizagem
                  </div>
                  <div className="border-x border-b border-slate-300 text-slate-700">
                    <table className="w-full text-left border-collapse text-[9px]">
                      <thead>
                        <tr className="bg-slate-50 border-b border-slate-300 text-slate-600 font-extrabold uppercase">
                          <th className="p-1.5 border-r border-slate-300">Etapa</th>
                          <th className="p-1.5 border-r border-slate-300">Avaliação</th>
                          <th className="p-1.5 border-r border-slate-300">Instrumentos de avaliação</th>
                          <th className="p-1.5 border-r border-slate-300 text-center">Datas previstas</th>
                          <th className="p-1.5 text-center">Valor máximo</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-350">
                        {selectedPlan.itensAvaliacao.map((it, idx) => (
                          <tr key={idx} className="hover:bg-slate-50/40">
                            <td className="p-1.5 border-r border-slate-300 font-bold">{it.etapa}</td>
                            <td className="p-1.5 border-r border-slate-300">{it.avaliacao}</td>
                            <td className="p-1.5 border-r border-slate-300">{it.instrumento}</td>
                            <td className="p-1.5 border-r border-slate-300 text-center font-mono font-bold text-slate-900">{it.dataPrevista}</td>
                            <td className="p-1.5 text-center font-mono font-bold text-[#009639]">{it.valorMaximo}.0</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>

                    <div className="p-3 bg-slate-50/50 border-t border-slate-300">
                      <span className="block font-bold text-[8px] text-slate-500 uppercase mb-1">
                        Observações/Detalhamento das Avaliações:
                      </span>
                      <p className="text-[9px] text-slate-700 italic leading-snug">
                        {selectedPlan.detalhamentoAvaliacoes}
                      </p>
                    </div>
                  </div>
                </div>

                {/* 06 RECUPERAÇÃO DA APRENDIZAGEM */}
                <div className="mb-4 print-card">
                  <div className="bg-slate-100 px-3 py-1 font-bold text-slate-800 border border-slate-300 uppercase tracking-wide text-[9.5px]">
                    06 Recuperação da Aprendizagem
                  </div>
                  <div className="border-x border-b border-slate-300 p-3 bg-white text-slate-700 text-justify text-[9.5px] leading-relaxed italic">
                    {selectedPlan.recuperacaoAprendizagem}
                  </div>
                </div>

                {/* 07 REFERÊNCIAS */}
                <div className="mb-4 print-card">
                  <div className="bg-slate-100 px-3 py-1 font-bold text-slate-800 border border-slate-300 uppercase tracking-wide text-[9.5px]">
                    07 Referências
                  </div>
                  <div className="border-x border-b border-slate-300 p-3 bg-white text-slate-700 space-y-3">
                    <div>
                      <span className="block font-sans font-extrabold text-[9px] text-slate-800 uppercase tracking-wider mb-1">
                        Bibliografia Básica
                      </span>
                      <ul className="list-disc pl-4 space-y-1 text-[9px]">
                        {selectedPlan.referencias.basica.map((ref, idx) => (
                          <li key={idx} className="break-words leading-relaxed">{ref}</li>
                        ))}
                      </ul>
                      {selectedPlan.referencias.basica.length === 0 && (
                        <p className="text-[9px] text-slate-400 italic">Nenhuma bibliografia básica registrada.</p>
                      )}
                    </div>

                    <div>
                      <span className="block font-sans font-extrabold text-[9px] text-slate-800 uppercase tracking-wider mb-1">
                        Bibliografia Complementar
                      </span>
                      <ul className="list-disc pl-4 space-y-1 text-[9px]">
                        {selectedPlan.referencias.complementar.map((ref, idx) => (
                          <li key={idx} className="break-words leading-relaxed">{ref}</li>
                        ))}
                      </ul>
                      {selectedPlan.referencias.complementar.length === 0 && (
                        <p className="text-[9px] text-slate-400 italic">Nenhuma bibliografia complementar registrada.</p>
                      )}
                    </div>
                  </div>
                </div>

                {/* 08 DETALHAMENTO DA PROPOSTA DE TRABALHO */}
                <div className="print-card">
                  <div className="bg-slate-100 px-3 py-1 font-bold text-slate-800 border border-slate-300 uppercase tracking-wide text-[9.5px]">
                    08 Detalhamento da Proposta de Trabalho
                  </div>
                  <div className="border-x border-b border-slate-300 text-slate-700">
                    <table className="w-full text-left border-collapse text-[9px] leading-normal">
                      <thead>
                        <tr className="bg-slate-50 border-b border-slate-300 font-extrabold uppercase text-slate-600">
                          <th className="p-1.5 border-r border-slate-300 w-20">Mês</th>
                          <th className="p-1.5 border-r border-slate-300 w-16 text-center">Período em dias</th>
                          <th className="p-1.5 border-r border-slate-300 w-10 text-center">Nº aulas</th>
                          <th className="p-1.5 border-r border-slate-300 w-28">Observações</th>
                          <th className="p-1.5 border-r border-slate-300">Conteúdo a ser desenvolvido</th>
                          <th className="p-1.5">Metodologia</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-300 align-top">
                        {selectedPlan.propostaTrabalho.map((row, idx) => (
                          <tr key={idx} className="hover:bg-slate-50/35">
                            <td className="p-1.5 border-r border-slate-300 font-bold">{row.mes}</td>
                            <td className="p-1.5 border-r border-slate-300 text-center font-mono">{row.periodo}</td>
                            <td className="p-1.5 border-r border-slate-300 text-center font-mono font-bold">{row.numAulas}</td>
                            <td className="p-1.5 border-r border-slate-300 text-[8px] text-slate-500 font-semibold">{row.observacoes}</td>
                            <td className="p-1.5 border-r border-slate-300 text-justify font-sans">{row.conteudo}</td>
                            <td className="p-1.5 text-slate-600 text-justify leading-tight whitespace-pre-wrap font-sans text-[8.5px]">{row.metodologia}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* BOTTOM FOOTER DOC INFO */}
                <div className="mt-8 pt-2 border-t border-slate-350 flex justify-between items-center text-[7.5px] text-slate-400">
                  <span>Impresso em {new Date().toLocaleDateString("pt-BR")}</span>
                  <span>IP/SaaS Segura Verificada IFMS Aquidauana</span>
                  <span>Página 1 de 1</span>
                </div>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
