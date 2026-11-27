import React, { useState } from 'react';
import {
  ArrowRight,
  Check,
  Copy,
  Pencil,
  Plus,
  RotateCcw,
  Trash2,
  X,
} from 'lucide-react';
import { Lead, LeadStatus, StagePlaybook, StrategyTool } from '../types';
import { getLeadAgeInfo } from '../utils/alerts';

interface EstrategiaViewProps {
  tools: StrategyTool[];
  leads: Lead[];
  stagePlaybooks: StagePlaybook[];
  onCreateTool: (payload: { title: string; description: string; items: string[] }) => Promise<void>;
  onUpdateTool: (
    id: string,
    payload: { label: string; title: string; description: string; items: string[] }
  ) => Promise<void>;
  onDeleteTool: (id: string) => Promise<void>;
  onResetTools: () => Promise<void>;
  onUpdatePlaybook: (
    stage: StagePlaybook['stage'],
    payload: Omit<StagePlaybook, 'stage'>
  ) => Promise<void>;
  onResetPlaybooks: () => Promise<void>;
  onGoToLeadsStage: (stage: LeadStatus) => void;
}

type PlaybookFilter = 'ALL' | StagePlaybook['stage'];

export default function EstrategiaView({
  tools,
  leads,
  stagePlaybooks,
  onCreateTool,
  onUpdateTool,
  onDeleteTool,
  onResetTools,
  onUpdatePlaybook,
  onResetPlaybooks,
  onGoToLeadsStage,
}: EstrategiaViewProps) {
  // Strategy tools modal state
  const [editingTool, setEditingTool] = useState<StrategyTool | null>(null);
  const [creatingNew, setCreatingNew] = useState(false);

  const [labelDraft, setLabelDraft] = useState('');
  const [titleDraft, setTitleDraft] = useState('');
  const [descriptionDraft, setDescriptionDraft] = useState('');
  const [itemsTextDraft, setItemsTextDraft] = useState('');
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Stage playbooks filter, copy feedback & edit modal state
  const [stageFilter, setStageFilter] = useState<PlaybookFilter>('ALL');
  const [copiedStage, setCopiedStage] = useState<string | null>(null);
  const [editingPlaybook, setEditingPlaybook] = useState<StagePlaybook | null>(null);
  const [pbMaxWaitDraft, setPbMaxWaitDraft] = useState('');
  const [pbDiagnosisDraft, setPbDiagnosisDraft] = useState('');
  const [pbActionsDraft, setPbActionsDraft] = useState('');
  const [pbTargetDraft, setPbTargetDraft] = useState('');
  const [pbWhatsappDraft, setPbWhatsappDraft] = useState('');
  const [savingPlaybook, setSavingPlaybook] = useState(false);
  const [playbookError, setPlaybookError] = useState<string | null>(null);

  const openEditModal = (tool: StrategyTool) => {
    setCreatingNew(false);
    setEditingTool(tool);
    setLabelDraft(tool.label);
    setTitleDraft(tool.title);
    setDescriptionDraft(tool.description);
    setItemsTextDraft(tool.items.join('\n'));
    setErrorMsg(null);
  };

  const openCreateModal = () => {
    setEditingTool(null);
    setCreatingNew(true);
    setLabelDraft(`Herramienta ${tools.length + 1}`);
    setTitleDraft('');
    setDescriptionDraft('');
    setItemsTextDraft('');
    setErrorMsg(null);
  };

  const closeModal = () => {
    setEditingTool(null);
    setCreatingNew(false);
    setErrorMsg(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (!titleDraft.trim() || !descriptionDraft.trim()) {
      setErrorMsg('El título y la descripción son obligatorios.');
      return;
    }
    const items = itemsTextDraft
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean);

    setSaving(true);
    try {
      if (creatingNew) {
        await onCreateTool({
          title: titleDraft.trim(),
          description: descriptionDraft.trim(),
          items,
        });
      } else if (editingTool) {
        await onUpdateTool(editingTool.id, {
          label: labelDraft.trim() || editingTool.label,
          title: titleDraft.trim(),
          description: descriptionDraft.trim(),
          items,
        });
      }
      closeModal();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'No se pudo guardar.');
    } finally {
      setSaving(false);
    }
  };

  const openPlaybookModal = (pb: StagePlaybook) => {
    setEditingPlaybook(pb);
    setPbMaxWaitDraft(pb.maxWaitLabel);
    setPbDiagnosisDraft(pb.diagnosis);
    setPbActionsDraft(pb.actions.join('\n'));
    setPbTargetDraft(pb.targetNextStage);
    setPbWhatsappDraft(pb.whatsappTemplate);
    setPlaybookError(null);
  };

  const handleSavePlaybook = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPlaybook) return;
    setPlaybookError(null);

    const actions = pbActionsDraft
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean);

    if (!pbDiagnosisDraft.trim() || actions.length === 0 || !pbTargetDraft.trim()) {
      setPlaybookError('Completa el diagnóstico, al menos una acción y el objetivo de avance.');
      return;
    }

    setSavingPlaybook(true);
    try {
      await onUpdatePlaybook(editingPlaybook.stage, {
        maxWaitLabel: pbMaxWaitDraft.trim() || editingPlaybook.maxWaitLabel,
        diagnosis: pbDiagnosisDraft.trim(),
        actions,
        targetNextStage: pbTargetDraft.trim(),
        whatsappTemplate: pbWhatsappDraft.trim() || editingPlaybook.whatsappTemplate,
      });
      setEditingPlaybook(null);
    } catch (err) {
      setPlaybookError(err instanceof Error ? err.message : 'No se pudo guardar el plan de etapa.');
    } finally {
      setSavingPlaybook(false);
    }
  };

  const handleCopyTemplate = async (stage: string, template: string) => {
    try {
      await navigator.clipboard.writeText(template);
      setCopiedStage(stage);
      setTimeout(() => {
        setCopiedStage((curr) => (curr === stage ? null : curr));
      }, 2200);
    } catch {
      // Ignore clipboard failures
    }
  };

  const getStageLeadStats = (stage: StagePlaybook['stage']) => {
    const stageLeads = leads.filter((l) => l.status === stage);
    const overdueCount = stageLeads.filter((l) => getLeadAgeInfo(l.createdAt).isOver24h).length;
    return { count: stageLeads.length, overdueCount };
  };

  const visiblePlaybooks =
    stageFilter === 'ALL'
      ? stagePlaybooks
      : stagePlaybooks.filter((pb) => pb.stage === stageFilter);

  return (
    <div className="space-y-12">
      {/* Section 1: Herramientas del plan de mejora */}
      <section aria-labelledby="tools-section-title" className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 id="tools-section-title" className="font-display text-xl font-bold text-[#23214B]">
              Herramientas del plan de mejora
            </h2>
            <p className="text-sm text-[#5A5F69]">
              Estrategias comerciales y de marketing para elevar la conversión en Las Gaviotas de Reque.
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onResetTools}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-medium text-[#4A4E57] transition-colors cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Restaurar base
            </button>
            <button
              type="button"
              onClick={openCreateModal}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#23214B] hover:bg-[#191738] text-white text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
            >
              <Plus className="h-4 w-4" />
              Agregar herramienta
            </button>
          </div>
        </div>

        {tools.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-xl p-12 text-center space-y-4">
            <p className="text-sm text-[#5A5F69]">
              No hay herramientas estratégicas configuradas en este momento.
            </p>
            <div className="flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={onResetTools}
                className="px-4 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-sm font-medium text-[#23214B] cursor-pointer"
              >
                Restaurar herramientas iniciales
              </button>
              <button
                type="button"
                onClick={openCreateModal}
                className="px-4 py-2 rounded-lg bg-[#23214B] text-white text-sm font-semibold hover:bg-[#191738] cursor-pointer"
              >
                Agregar herramienta
              </button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
            {tools.map((tool) => (
              <article
                key={tool.id}
                className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between space-y-6"
              >
                <div className="space-y-3">
                  <p className="text-xs font-semibold text-[#C85A2B]">{tool.label}</p>
                  <h3 className="font-display text-lg font-bold text-[#23214B] leading-snug">
                    {tool.title}
                  </h3>
                  <p className="text-sm text-[#5A5F69] leading-relaxed">{tool.description}</p>

                  {tool.items.length > 0 && (
                    <ul className="pt-3 border-t border-slate-100 space-y-2 text-sm text-[#2D313B]">
                      {tool.items.map((item, idx) => (
                        <li key={idx} className="flex items-start gap-2">
                          <span aria-hidden="true" className="text-[#C85A2B] font-bold leading-5">
                            ·
                          </span>
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => openEditModal(tool)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-medium text-[#23214B] transition-colors cursor-pointer"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    Editar
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteTool(tool.id)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-red-50 hover:border-red-200 text-xs font-medium text-[#DC2626] transition-colors cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Quitar
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Section 2: Qué implementar si un lead se estanca en una etapa del embudo */}
      <section aria-labelledby="playbook-section-title" className="space-y-6 pt-4 border-t border-slate-200">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1 max-w-3xl">
            <p className="text-xs font-semibold text-[#C85A2B]">
              Protocolo de rescate y seguimiento comercial
            </p>
            <h2 id="playbook-section-title" className="font-display text-xl sm:text-2xl font-bold text-[#23214B]">
              Qué implementar si un lead se queda estancado en el embudo
            </h2>
            <p className="text-sm text-[#5A5F69]">
              Acciones concretas y mensajes listos para destrabar prospectos según la etapa donde se detuvieron.
            </p>
          </div>

          <button
            type="button"
            onClick={onResetPlaybooks}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-medium text-[#4A4E57] transition-colors cursor-pointer whitespace-nowrap"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Restaurar protocolos
          </button>
        </div>

        {/* Interactive Stage Filter Bar with Live Lead Counts */}
        <div
          role="tablist"
          aria-label="Filtrar protocolo por etapa del embudo"
          className="inline-flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg border border-slate-200"
        >
          <button
            type="button"
            onClick={() => setStageFilter('ALL')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
              stageFilter === 'ALL'
                ? 'bg-white text-[#23214B] shadow-sm font-semibold'
                : 'text-[#5A5F69] hover:text-[#23214B]'
            }`}
          >
            Todas las etapas
          </button>
          {stagePlaybooks.map((pb) => {
            const stats = getStageLeadStats(pb.stage);
            const isSelected = stageFilter === pb.stage;
            return (
              <button
                key={pb.stage}
                type="button"
                onClick={() => setStageFilter(pb.stage)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap tabular-nums ${
                  isSelected
                    ? 'bg-white text-[#23214B] shadow-sm font-semibold'
                    : 'text-[#5A5F69] hover:text-[#23214B]'
                }`}
              >
                {pb.stage} · {stats.count}
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
          {visiblePlaybooks.map((pb, idx) => {
            const stats = getStageLeadStats(pb.stage);
            const isCopied = copiedStage === pb.stage;

            return (
              <article
                key={pb.stage}
                className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between space-y-5"
              >
                <div className="space-y-4">
                  {/* Stage Header + Live Count */}
                  <div className="flex flex-wrap items-baseline justify-between gap-2 pb-3 border-b border-slate-100">
                    <div>
                      <div className="flex items-center gap-2 text-xs text-[#6E7175]">
                        <span className="font-semibold text-[#C85A2B]">Etapa 0{idx + 1}</span>
                        <span aria-hidden="true">·</span>
                        <span>{pb.maxWaitLabel}</span>
                      </div>
                      <h3 className="mt-1 font-display text-lg font-bold text-[#23214B]">
                        Si se estanca en {pb.stage}
                      </h3>
                    </div>

                    <div className="text-right tabular-nums">
                      <span
                        className={`text-xs font-semibold ${
                          stats.count > 0 ? 'text-[#C85A2B]' : 'text-[#6E7175]'
                        }`}
                      >
                        {stats.count} {stats.count === 1 ? 'lead actual' : 'leads actuales'}
                      </span>
                      {pb.stage === 'Nuevo' && stats.overdueCount > 0 && (
                        <p className="text-xs font-medium text-[#DC2626]">
                          {stats.overdueCount} con más de 24 h
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Diagnosis */}
                  <div>
                    <p className="text-xs font-semibold text-[#6E7175]">Por qué ocurre</p>
                    <p className="mt-1 text-sm text-[#4A4E57] leading-relaxed">{pb.diagnosis}</p>
                  </div>

                  {/* Actions to implement */}
                  <div>
                    <p className="text-xs font-semibold text-[#23214B]">Qué debemos implementar</p>
                    <ul className="mt-2 space-y-2 text-sm text-[#2D313B]">
                      {pb.actions.map((action, aIdx) => (
                        <li key={aIdx} className="flex items-start gap-2">
                          <span aria-hidden="true" className="text-[#C85A2B] font-bold leading-5">
                            ·
                          </span>
                          <span>{action}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* Target Next Stage */}
                  <div className="pt-2 flex items-center gap-2 text-xs font-semibold text-[#16A34A]">
                    <ArrowRight className="h-3.5 w-3.5 shrink-0" />
                    <span>Meta: {pb.targetNextStage}</span>
                  </div>

                  {/* WhatsApp Quick Template */}
                  <div className="bg-[#F8F9FB] border border-slate-200 rounded-lg p-3.5 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-[#23214B]">
                        Mensaje sugerido por WhatsApp
                      </span>
                      <button
                        type="button"
                        onClick={() => handleCopyTemplate(pb.stage, pb.whatsappTemplate)}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-slate-300 bg-white hover:bg-slate-50 text-xs font-medium text-[#23214B] transition-colors cursor-pointer whitespace-nowrap"
                      >
                        {isCopied ? (
                          <>
                            <Check className="h-3.5 w-3.5 text-[#16A34A]" />
                            Copiado
                          </>
                        ) : (
                          <>
                            <Copy className="h-3.5 w-3.5" />
                            Copiar mensaje
                          </>
                        )}
                      </button>
                    </div>
                    <p className="text-xs text-[#4A4E57] leading-relaxed">{pb.whatsappTemplate}</p>
                  </div>
                </div>

                {/* Card Actions */}
                <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => onGoToLeadsStage(pb.stage)}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#23214B] hover:text-[#C85A2B] transition-colors cursor-pointer"
                  >
                    Ver leads en {pb.stage} ({stats.count})
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>

                  <button
                    type="button"
                    onClick={() => openPlaybookModal(pb)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-medium text-[#23214B] transition-colors cursor-pointer"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    Editar protocolo
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Edit / Create Strategy Tool Modal */}
      {(editingTool || creatingNew) && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="tool-modal-title"
          className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-[1px] flex items-center justify-center p-4"
        >
          <div className="bg-white border border-slate-200 rounded-xl w-full max-w-lg p-6 space-y-4 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 id="tool-modal-title" className="font-display text-lg font-bold text-[#23214B]">
                {creatingNew ? 'Nueva herramienta estratégica' : `Editar ${editingTool?.label}`}
              </h3>
              <button
                type="button"
                onClick={closeModal}
                aria-label="Cerrar"
                className="p-1.5 rounded-md text-slate-400 hover:text-[#23214B] hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              {!creatingNew && (
                <div>
                  <label htmlFor="tool-label" className="block text-sm font-medium text-[#23214B] mb-1">
                    Etiqueta
                  </label>
                  <input
                    id="tool-label"
                    type="text"
                    value={labelDraft}
                    onChange={(e) => setLabelDraft(e.target.value)}
                    className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#23214B]/20"
                  />
                </div>
              )}

              <div>
                <label htmlFor="tool-title" className="block text-sm font-medium text-[#23214B] mb-1">
                  Título
                </label>
                <input
                  id="tool-title"
                  type="text"
                  required
                  value={titleDraft}
                  onChange={(e) => setTitleDraft(e.target.value)}
                  placeholder="Ej. Segmentación de clientes"
                  className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#23214B]/20"
                />
              </div>

              <div>
                <label htmlFor="tool-desc" className="block text-sm font-medium text-[#23214B] mb-1">
                  Descripción
                </label>
                <textarea
                  id="tool-desc"
                  rows={2}
                  required
                  value={descriptionDraft}
                  onChange={(e) => setDescriptionDraft(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#23214B]/20"
                />
              </div>

              <div>
                <label htmlFor="tool-items" className="block text-sm font-medium text-[#23214B] mb-1">
                  Acciones o puntos clave (uno por línea)
                </label>
                <textarea
                  id="tool-items"
                  rows={4}
                  value={itemsTextDraft}
                  onChange={(e) => setItemsTextDraft(e.target.value)}
                  placeholder="Escribe cada punto en una nueva línea..."
                  className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#23214B]/20"
                />
              </div>

              {errorMsg && (
                <p className="text-xs font-medium text-[#DC2626] bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                  {errorMsg}
                </p>
              )}

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={closeModal}
                  className="px-4 py-2 rounded-lg border border-slate-300 text-sm font-medium text-[#4A4E57] hover:bg-slate-50 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 rounded-lg bg-[#23214B] hover:bg-[#191738] disabled:opacity-60 text-white text-sm font-semibold cursor-pointer"
                >
                  {saving ? 'Guardando...' : 'Guardar cambios'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Stage Playbook Modal */}
      {editingPlaybook && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="playbook-modal-title"
          className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-[1px] flex items-center justify-center p-4"
        >
          <div className="bg-white border border-slate-200 rounded-xl w-full max-w-lg p-6 space-y-4 shadow-xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h3 id="playbook-modal-title" className="font-display text-lg font-bold text-[#23214B]">
                Editar protocolo · Etapa {editingPlaybook.stage}
              </h3>
              <button
                type="button"
                onClick={() => setEditingPlaybook(null)}
                aria-label="Cerrar"
                className="p-1.5 rounded-md text-slate-400 hover:text-[#23214B] hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSavePlaybook} className="space-y-4">
              <div>
                <label htmlFor="pb-wait" className="block text-sm font-medium text-[#23214B] mb-1">
                  Tiempo máximo recomendado en etapa
                </label>
                <input
                  id="pb-wait"
                  type="text"
                  value={pbMaxWaitDraft}
                  onChange={(e) => setPbMaxWaitDraft(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#23214B]/20"
                />
              </div>

              <div>
                <label htmlFor="pb-diagnosis" className="block text-sm font-medium text-[#23214B] mb-1">
                  Por qué se estanca (diagnóstico)
                </label>
                <textarea
                  id="pb-diagnosis"
                  rows={2}
                  required
                  value={pbDiagnosisDraft}
                  onChange={(e) => setPbDiagnosisDraft(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#23214B]/20"
                />
              </div>

              <div>
                <label htmlFor="pb-actions" className="block text-sm font-medium text-[#23214B] mb-1">
                  Acciones a implementar (una por línea)
                </label>
                <textarea
                  id="pb-actions"
                  rows={4}
                  required
                  value={pbActionsDraft}
                  onChange={(e) => setPbActionsDraft(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#23214B]/20"
                />
              </div>

              <div>
                <label htmlFor="pb-target" className="block text-sm font-medium text-[#23214B] mb-1">
                  Meta de avance
                </label>
                <input
                  id="pb-target"
                  type="text"
                  required
                  value={pbTargetDraft}
                  onChange={(e) => setPbTargetDraft(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#23214B]/20"
                />
              </div>

              <div>
                <label htmlFor="pb-whatsapp" className="block text-sm font-medium text-[#23214B] mb-1">
                  Plantilla de mensaje WhatsApp
                </label>
                <textarea
                  id="pb-whatsapp"
                  rows={3}
                  value={pbWhatsappDraft}
                  onChange={(e) => setPbWhatsappDraft(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#23214B]/20"
                />
              </div>

              {playbookError && (
                <p className="text-xs font-medium text-[#DC2626] bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                  {playbookError}
                </p>
              )}

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingPlaybook(null)}
                  className="px-4 py-2 rounded-lg border border-slate-300 text-sm font-medium text-[#4A4E57] hover:bg-slate-50 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={savingPlaybook}
                  className="px-4 py-2 rounded-lg bg-[#23214B] hover:bg-[#191738] disabled:opacity-60 text-white text-sm font-semibold cursor-pointer"
                >
                  {savingPlaybook ? 'Guardando...' : 'Guardar protocolo'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
