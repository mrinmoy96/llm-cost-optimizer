import { useEffect, useMemo, useState } from 'react';
import type { FormEvent, ReactNode } from 'react';
import {
  Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer,
  Tooltip, XAxis, YAxis,
} from 'recharts';
import { calculateCostSummary } from './domain/costEngine';
import { MODEL_CATALOG } from './domain/modelCatalog';
import type { CostSummary, QualityRequirement, TaskType, WorkloadInput } from './domain/types';
import { extractWorkloadFromDescription, type ExtractWorkloadResponse } from './services/extractWorkload';
import { createReportShare, emailReport, saveReport, submitLead } from './services/reports';

const STORAGE_KEY = 'tokenwise-day4-workloads-v1';
const taskOptions: Array<{ value: TaskType; label: string }> = [
  { value: 'chat', label: 'Chat / support' },
  { value: 'classification-extraction', label: 'Classification & extraction' },
  { value: 'summarization', label: 'Summarization' },
  { value: 'code-generation', label: 'Code generation' },
  { value: 'rag-qa', label: 'RAG question answering' },
  { value: 'agentic-multistep', label: 'Agentic / multi-step' },
];
const qualityOptions: Array<{ value: QualityRequirement; label: string }> = [
  { value: 'cheapest-that-works', label: 'Cheapest that works' },
  { value: 'good-enough', label: 'Balanced quality' },
  { value: 'must-stay-frontier', label: 'Must stay top-tier' },
];
const currency = (value: number) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(value);
const compact = (value: number) => new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 }).format(value);
const makeId = () => `workload-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

function createWorkload(overrides: Partial<WorkloadInput> = {}): WorkloadInput {
  return {
    id: makeId(), title: 'Customer support assistant', currentModelId: MODEL_CATALOG.find((m) => m.id === 'gpt-6.2-sol')?.id ?? MODEL_CATALOG[0].id,
    monthlyRequests: 500_000, averageInputTokens: 1200, averageOutputTokens: 350,
    taskType: 'chat', qualityRequirement: 'good-enough', repeatedPrefixPercent: 35, nonUrgentPercent: 20,
    ...overrides,
  };
}

function loadWorkloads(): WorkloadInput[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [createWorkload()];
    const parsed = JSON.parse(raw) as WorkloadInput[];
    return Array.isArray(parsed) && parsed.length ? parsed : [createWorkload()];
  } catch { return [createWorkload()]; }
}

function mapExtractedTask(value: string | null): TaskType {
  if (value === 'coding') return 'code-generation';
  if (value === 'classification' || value === 'extraction') return 'classification-extraction';
  if (value === 'summarization') return 'summarization';
  if (value === 'reasoning') return 'agentic-multistep';
  return 'chat';
}
function mapExtractedQuality(value: string | null): QualityRequirement {
  if (value === 'must_stay_top_tier') return 'must-stay-frontier';
  if (value === 'economy') return 'cheapest-that-works';
  return 'good-enough';
}
function findModelId(provider: string | null, modelName: string | null): string {
  const providerNames: Record<string, string> = { openai: 'OpenAI', anthropic: 'Anthropic', google: 'Google', mistral: 'Mistral', deepseek: 'DeepSeek', groq: 'Groq' };
  const candidates = MODEL_CATALOG.filter((m) => !provider || m.provider.toLowerCase().includes(providerNames[provider]?.toLowerCase() ?? provider));
  const normalized = modelName?.toLowerCase().replace(/[^a-z0-9]/g, '') ?? '';
  const exact = candidates.find((m) => normalized && (m.name.toLowerCase().replace(/[^a-z0-9]/g, '').includes(normalized) || normalized.includes(m.name.toLowerCase().replace(/[^a-z0-9]/g, ''))));
  return (exact ?? candidates[0] ?? MODEL_CATALOG[0]).id;
}

function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) {
  return <label className="field"><span className="field-label">{label}</span>{children}{hint && <small>{hint}</small>}</label>;
}

export default function App() {
  const [workloads, setWorkloads] = useState<WorkloadInput[]>(loadWorkloads);
  const [description, setDescription] = useState('');
  const [extracting, setExtracting] = useState(false);
  const [extractError, setExtractError] = useState('');
  const [extractMeta, setExtractMeta] = useState<ExtractWorkloadResponse['meta'] | null>(null);
  const [extractionReview, setExtractionReview] = useState<ExtractWorkloadResponse['data'] | null>(null);
  const [reviewNote, setReviewNote] = useState('');
  const [activeTab, setActiveTab] = useState<'workloads' | 'results'>('workloads');
  const [engineError, setEngineError] = useState('');
  const [reportName, setReportName] = useState('TokenWise AI cost optimization report');
  const [savedReport, setSavedReport] = useState<{ id: string; createdAt: string } | null>(null);
  const [savingReport, setSavingReport] = useState(false);
  const [saveFeedback, setSaveFeedback] = useState('');
  const [shareUrl, setShareUrl] = useState('');
  const [sharingReport, setSharingReport] = useState(false);
  const [shareFeedback, setShareFeedback] = useState('');
  const [recipientEmail, setRecipientEmail] = useState('');
  const [sendingEmail, setSendingEmail] = useState(false);
  const [emailFeedback, setEmailFeedback] = useState('');
  const [leadOpen, setLeadOpen] = useState(false);
  const [leadName, setLeadName] = useState('');
  const [leadEmail, setLeadEmail] = useState('');
  const [leadCompany, setLeadCompany] = useState('');
  const [leadMessage, setLeadMessage] = useState('');
  const [leadConsent, setLeadConsent] = useState(false);
  const [submittingLead, setSubmittingLead] = useState(false);
  const [leadFeedback, setLeadFeedback] = useState('');

  useEffect(() => { localStorage.setItem(STORAGE_KEY, JSON.stringify(workloads)); }, [workloads]);

  const summary: CostSummary | null = useMemo(() => {
    try { return calculateCostSummary(workloads); } catch { return null; }
  }, [workloads]);

  function invalidateSavedReport() {
    setSavedReport(null); setShareUrl(''); setSaveFeedback(''); setShareFeedback(''); setEmailFeedback('');
  }
  function updateWorkload(id: string, patch: Partial<WorkloadInput>) {
    invalidateSavedReport();
    setWorkloads((current) => current.map((item) => item.id === id ? { ...item, ...patch } : item));
  }
  function addWorkload() {
    invalidateSavedReport();
    setWorkloads((current) => [...current, createWorkload({ title: `AI workload ${current.length + 1}` })]);
  }
  function removeWorkload(id: string) {
    invalidateSavedReport();
    setWorkloads((current) => current.length > 1 ? current.filter((item) => item.id !== id) : current);
  }

  async function handleExtract() {
    setExtractError(''); setReviewNote(''); setExtractMeta(null); setExtractionReview(null);
    if (description.trim().length < 12) { setExtractError('Please enter at least 12 characters describing your workload.'); return; }
    setExtracting(true);
    try {
      const response = await extractWorkloadFromDescription(description.trim());
      const data = response.data;
      const missing = data.missingFields.length > 0;
      const newWorkload = createWorkload({
        title: data.workloadName || 'AI-extracted workload',
        currentModelId: findModelId(data.provider, data.model),
        monthlyRequests: data.monthlyRequests ?? 500_000,
        averageInputTokens: data.avgInputTokens ?? 1200,
        averageOutputTokens: data.avgOutputTokens ?? 350,
        taskType: mapExtractedTask(data.taskType),
        qualityRequirement: mapExtractedQuality(data.qualityRequirement),
        repeatedPrefixPercent: data.repeatedPromptPercentage ?? 0,
        nonUrgentPercent: data.nonUrgentPercentage ?? 0,
      });
      invalidateSavedReport();
      setWorkloads((current) => [...current, newWorkload]);
      setExtractMeta(response.meta);
      setExtractionReview(data);
      setReviewNote(missing
        ? `Some fields were missing. Temporary starter values were inserted for ${data.missingFields.join(', ')}. Review and replace them before trusting the estimate.`
        : 'Extraction complete. Review every field and confirm the selected model before calculating.');
      setDescription(''); setActiveTab('workloads');
    } catch (error) {
      setExtractError(error instanceof Error ? error.message : 'Could not analyze this workload. Manual entry is still available.');
    } finally { setExtracting(false); }
  }

  function runCalculation() {
    try { calculateCostSummary(workloads); setEngineError(''); setActiveTab('results'); }
    catch (error) { setEngineError(error instanceof Error ? error.message : 'Please review workload values.'); }
  }

  async function handleSaveReport() {
    if (!summary) { setSaveFeedback('Fix workload values before saving the report.'); return; }
    setSavingReport(true); setSaveFeedback(''); setShareFeedback(''); setEmailFeedback('');
    try {
      const response = await saveReport(reportName, workloads);
      setSavedReport(response.report);
      setSaveFeedback(`Saved successfully · ${new Date(response.report.createdAt).toLocaleString()}`);
    } catch (error) {
      setSaveFeedback(error instanceof Error ? error.message : 'Could not save this report.');
    } finally { setSavingReport(false); }
  }

  async function handleCreateShare() {
    if (!savedReport) return;
    setSharingReport(true); setShareFeedback('');
    try {
      const response = await createReportShare(savedReport.id);
      setShareUrl(response.shareUrl);
      setShareFeedback('Public link created. Anyone with this link can view the sanitized report.');
    } catch (error) { setShareFeedback(error instanceof Error ? error.message : 'Could not create a share link.'); }
    finally { setSharingReport(false); }
  }

  async function handleCopyShare() {
    if (!shareUrl) return;
    try { await navigator.clipboard.writeText(shareUrl); setShareFeedback('Share link copied to clipboard.'); }
    catch { setShareFeedback('Clipboard access was blocked. Select and copy the link manually.'); }
  }

  async function handleEmailReport() {
    if (!savedReport) return;
    setSendingEmail(true); setEmailFeedback('');
    try {
      const response = await emailReport(savedReport.id, recipientEmail);
      setEmailFeedback(response.message);
    } catch (error) { setEmailFeedback(error instanceof Error ? error.message : 'Could not send the report.'); }
    finally { setSendingEmail(false); }
  }

  async function handleLeadSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!savedReport) { setLeadFeedback('Save your report before requesting an enterprise review.'); return; }
    if (!leadConsent) { setLeadFeedback('Please confirm consent before submitting.'); return; }
    setSubmittingLead(true); setLeadFeedback('');
    try {
      const response = await submitLead({ reportId: savedReport.id, name: leadName, email: leadEmail, companyName: leadCompany, message: leadMessage, consent: true });
      setLeadFeedback(response.message); setLeadOpen(false);
    } catch (error) { setLeadFeedback(error instanceof Error ? error.message : 'Could not submit your request.'); }
    finally { setSubmittingLead(false); }
  }

  const chartData = summary ? [
    { name: 'Model switch', value: Math.max(0, summary.savingsByLever.modelSwitch) },
    { name: 'Caching', value: Math.max(0, summary.savingsByLever.caching) },
    { name: 'Batch', value: Math.max(0, summary.savingsByLever.batch) },
    { name: 'Routing', value: Math.max(0, summary.savingsByLever.routing) },
    { name: 'Meterline', value: Math.max(0, summary.savingsByLever.meterline) },
  ] : [];
  const barData = summary ? [
    { name: 'Current spend', amount: summary.baselineMonthlySpend },
    { name: 'Optimized spend', amount: summary.optimizedMonthlySpend },
  ] : [];
  const highSavings = (summary?.monthlySavings ?? 0) > 1000;
  const lowSavings = (summary?.monthlySavings ?? 0) < 50;

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <a className="brand" href="#overview"><span className="brand-mark">T</span><span>tokenwise<span className="brand-dot">.</span><small>by meterline</small></span></a>
        <div className="side-label">WORKSPACE</div>
        <a className="side-link active" href="#overview"><span>▦</span> Cost overview</a>
        <button className={`side-link ${activeTab === 'workloads' ? 'selected' : ''}`} onClick={() => setActiveTab('workloads')}><span>◫</span> Workloads <b>{workloads.length}</b></button>
        <button className={`side-link ${activeTab === 'results' ? 'selected' : ''}`} onClick={() => setActiveTab('results')}><span>⌁</span> Optimization report</button>
        <div className="sidebar-bottom"><div className="status-dot"/> Calculator ready <small>Local estimate · USD</small></div>
      </aside>

      <main className="main-area" id="overview">
        <header className="topbar"><div><div className="eyebrow">METERLINE / TOKENWISE</div><h1>LLM cost intelligence</h1></div><div className="topbar-right"><span className="secure-pill">● Estimates only</span><div className="avatar">TW</div></div></header>
        <section className="welcome"><div><p className="eyebrow cyan">AI SPEND OPTIMIZATION</p><h2>Make every token<br/><em>work harder.</em></h2><p>Understand your current inference spend, then uncover practical savings without compromising the quality your workloads need.</p></div><div className="welcome-art"><div className="orbit orbit-one"/><div className="orbit orbit-two"/><div className="orbit-core">T<span>W</span></div><span className="orbit-tag tag-one">MODEL ROUTING</span><span className="orbit-tag tag-two">SMART CACHING</span><span className="orbit-tag tag-three">COST CONTROL</span></div></section>

        <section className="metric-grid">
          <Metric label="CURRENT MONTHLY SPEND" value={currency(summary?.baselineMonthlySpend ?? 0)} note="Based on entered workloads" icon="$" />
          <Metric label="POTENTIAL MONTHLY SAVINGS" value={currency(summary?.monthlySavings ?? 0)} note="Estimated across all levers" icon="↘" accent />
          <Metric label="OPTIMIZED MONTHLY SPEND" value={currency(summary?.optimizedMonthlySpend ?? 0)} note="After modeled optimizations" icon="◎" />
          <Metric label="ANNUALIZED SAVINGS" value={currency(summary?.yearlySavings ?? 0)} note="Monthly estimate × 12" icon="↗" />
        </section>

        <div className="tab-row"><button className={activeTab === 'workloads' ? 'tab active-tab' : 'tab'} onClick={() => setActiveTab('workloads')}>01 &nbsp; Workload setup</button><button className={activeTab === 'results' ? 'tab active-tab' : 'tab'} onClick={() => setActiveTab('results')}>02 &nbsp; Optimization report</button><span className="tab-spacer"/><span className="autosave">● Auto-saved in this browser</span></div>

        {activeTab === 'workloads' ? <>
          <section className="panel ai-panel"><div className="panel-heading"><div><span className="step-tag">AI ASSISTED INTAKE</span><h3>Describe your AI workload</h3><p>Let the assistant structure your usage details. You stay in control of every value.</p></div><div className="ai-chip">✳ AI POWERED</div></div>
            <textarea value={description} onChange={(e) => setDescription(e.target.value)} maxLength={1500} placeholder="Example: Our support chatbot uses GPT-4o. It handles around 500,000 requests each month, with about 1,200 input tokens and 350 output tokens per request. Around 30% of prompts share a common prefix, and 20% of requests can wait..." />
            <div className="ai-actions"><span>{description.length}/1,500 characters · AI extracts facts, not costs</span><button className="button button-ai" onClick={handleExtract} disabled={extracting}>{extracting ? 'Analyzing…' : '✳ Extract workload'}</button></div>
            {extractError && <p className="alert error">{extractError}</p>}{reviewNote && <p className="alert info">{reviewNote}</p>}{extractionReview && <div className="provenance-panel"><strong>Extraction provenance · review before calculating</strong><div className="provenance-grid">{Object.entries(extractionReview.fieldSources).map(([field, source]) => <span key={field}><b>{field.replace(/[A-Z]/g, (letter) => ` ${letter.toLowerCase()}`)}</b><i className={`source-${source}`}>{source}</i></span>)}</div></div>}{extractMeta && <p className="micro-note">Extracted with {extractMeta.model} · {extractMeta.usage.promptTokens + extractMeta.usage.completionTokens} tokens used · {extractMeta.remainingHourlyRequests} hourly requests remaining</p>}
          </section>

          <section className="section-heading"><div><span className="step-tag">YOUR CURRENT AI STACK</span><h3>Workload configuration <span className="count-pill">{workloads.length}</span></h3><p>Review or edit each workload before running the cost model.</p></div><button className="button button-outline" onClick={addWorkload}>＋ Add workload</button></section>
          <div className="workload-list">{workloads.map((workload, index) => <article className="panel workload-card" key={workload.id}><div className="workload-title-row"><div className="workload-number">{String(index + 1).padStart(2, '0')}</div><div className="workload-title"><h4>{workload.title || `Workload ${index + 1}`}</h4><span>Workload configuration · editable</span></div>{workloads.length > 1 && <button className="remove-button" onClick={() => removeWorkload(workload.id)} aria-label="Remove workload">Remove ×</button>}</div>
              <div className="form-grid">
                <Field label="Workload name"><input value={workload.title} onChange={(e) => updateWorkload(workload.id, { title: e.target.value })} /></Field>
                <Field label="Current provider model"><select value={workload.currentModelId} onChange={(e) => updateWorkload(workload.id, { currentModelId: e.target.value })}>{MODEL_CATALOG.filter((m) => m.active).map((model) => <option key={model.id} value={model.id}>{model.provider} · {model.name} ({model.tier})</option>)}</select></Field>
                <Field label="Monthly requests"><input type="number" min="0" step="1" value={workload.monthlyRequests} onChange={(e) => updateWorkload(workload.id, { monthlyRequests: Number(e.target.value) })} /></Field>
                <Field label="Average input tokens / request"><input type="number" min="0" step="1" value={workload.averageInputTokens} onChange={(e) => updateWorkload(workload.id, { averageInputTokens: Number(e.target.value) })} /></Field>
                <Field label="Average output tokens / request"><input type="number" min="0" step="1" value={workload.averageOutputTokens} onChange={(e) => updateWorkload(workload.id, { averageOutputTokens: Number(e.target.value) })} /></Field>
                <Field label="Task type"><select value={workload.taskType} onChange={(event) => updateWorkload(workload.id, { taskType: event.target.value as TaskType })}>{taskOptions.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}</select></Field>
                <Field label="Quality requirement"><select value={workload.qualityRequirement} onChange={(event) => updateWorkload(workload.id, { qualityRequirement: event.target.value as QualityRequirement })}>{qualityOptions.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}</select></Field>
                <Field label={`Repeated prompt prefix · ${workload.repeatedPrefixPercent}%`} hint="Share of input tokens that repeat across requests."><input type="range" min="0" max="100" value={workload.repeatedPrefixPercent} onChange={(e) => updateWorkload(workload.id, { repeatedPrefixPercent: Number(e.target.value) })} /></Field>
                <Field label={`Non-urgent traffic · ${workload.nonUrgentPercent}%`} hint="Requests that can wait up to 24 hours."><input type="range" min="0" max="100" value={workload.nonUrgentPercent} onChange={(e) => updateWorkload(workload.id, { nonUrgentPercent: Number(e.target.value) })} /></Field>
              </div>
            </article>)}</div>
          {engineError && <p className="alert error">{engineError}</p>}
          <div className="calculate-row"><div><strong>Ready to optimize?</strong><span>The deterministic engine calculates every lever in sequence.</span></div><button className="button button-primary" onClick={runCalculation}>Calculate optimization <span>→</span></button></div>
        </> : <>
          <section className="report-intro"><div><span className="step-tag">COST OPTIMIZATION REPORT</span><h3>Your savings opportunity</h3><p>Calculated from the workloads currently saved in this browser.</p></div><button className="button button-outline" onClick={() => setActiveTab('workloads')}>← Edit workloads</button></section>
          {!summary ? <div className="panel alert error">The current workload data could not be calculated. Return to workload setup and review the values.</div> : <>
            <section className="result-hero"><div><span>ESTIMATED MONTHLY SAVINGS</span><strong>{currency(summary.monthlySavings)}</strong><small>{currency(summary.yearlySavings)} annualized · {summary.baselineMonthlySpend > 0 ? `${((summary.monthlySavings / summary.baselineMonthlySpend) * 100).toFixed(1)}%` : '0%'} reduction</small></div><div className="result-hero-side"><span>BASELINE</span><b>{currency(summary.baselineMonthlySpend)}</b><i>↓</i><span>OPTIMIZED</span><b>{currency(summary.optimizedMonthlySpend)}</b></div></section>
            <div className="report-grid"><section className="panel chart-panel"><div className="chart-heading"><div><h4>Spend comparison</h4><p>Monthly USD · current vs optimized</p></div><span className="chart-legend">● USD</span></div><div className="chart-area"><ResponsiveContainer width="100%" height="100%"><BarChart data={barData} margin={{ top: 10, right: 10, left: 4, bottom: 0 }}><CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e8edf3"/><XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#7b8798', fontSize: 12 }}/><YAxis axisLine={false} tickLine={false} tick={{ fill: '#7b8798', fontSize: 11 }} tickFormatter={(v) => `$${compact(v)}`}/><Tooltip formatter={(value) => currency(Number(value))}/><Bar dataKey="amount" radius={[7,7,0,0]} barSize={76}>{barData.map((entry, index) => <Cell key={entry.name} fill={index === 0 ? '#a8b4c4' : '#18a999'}/>)}</Bar></BarChart></ResponsiveContainer></div></section>
              <section className="panel chart-panel"><div className="chart-heading"><div><h4>Savings attribution</h4><p>Contribution by optimization lever</p></div></div><div className="donut-wrap"><ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={chartData} dataKey="value" nameKey="name" innerRadius={63} outerRadius={88} paddingAngle={3}>{chartData.map((item, index) => <Cell key={item.name} fill={['#1b9e91','#5688d8','#8a75d1','#e6a64b','#273b58'][index]}/>)}</Pie><Tooltip formatter={(value) => currency(Number(value))}/></PieChart></ResponsiveContainer><div className="donut-center"><strong>{currency(summary.monthlySavings)}</strong><span>TOTAL SAVED</span></div></div><div className="legend-list">{chartData.map((item, index) => <div key={item.name}><span><i style={{ background: ['#1b9e91','#5688d8','#8a75d1','#e6a64b','#273b58'][index] }}/>{item.name}</span><b>{currency(item.value)}</b></div>)}</div></section></div>
            <section className="panel table-panel"><div className="chart-heading"><div><h4>Workload-level recommendations</h4><p>See the recommended model and modeled monthly impact.</p></div></div><div className="table-scroll"><table><thead><tr><th>WORKLOAD</th><th>CURRENT MODEL</th><th>RECOMMENDED MODEL</th><th>BASELINE</th><th>OPTIMIZED</th><th>SAVED / MO</th></tr></thead><tbody>{summary.workloads.map((item) => <tr key={item.workloadId}><td><strong>{item.title}</strong></td><td>{item.currentModel.name}</td><td><strong>{item.recommendedModel.name}</strong>{item.routingModel && <small> + {item.routingModel.name} routing</small>}</td><td>{currency(item.baselineMonthlyCost)}</td><td>{currency(item.optimizedMonthlyCost)}</td><td className="positive">{currency(item.monthlySavings)}</td></tr>)}</tbody></table></div></section>
            <section className="panel stages-panel"><div className="chart-heading"><div><h4>Optimization breakdown</h4><p>Sequential stages; each saving is counted once.</p></div></div><div className="stage-list">{[
              ['01','Model selection','Choose the least expensive eligible model',summary.savingsByLever.modelSwitch],
              ['02','Prompt caching','Reduce cost on reusable input prefixes',summary.savingsByLever.caching],
              ['03','Batch processing','Discount eligible non-urgent requests',summary.savingsByLever.batch],
              ['04','Smart routing','Route simpler frontier workloads to a smaller model',summary.savingsByLever.routing],
              ['05','Meterline advantage','Apply modeled 20% committed-capacity discount',summary.savingsByLever.meterline],
            ].map(([number, title, detail, amount]) => <div className="stage-row" key={String(number)}><span className="stage-number">{number}</span><div><b>{title}</b><small>{detail}</small></div><strong>{currency(Number(amount))}</strong></div>)}</div></section>
            {summary.workloads.some((item) => item.warnings.length) && <section className="panel warning-panel"><h4>Assumptions to review</h4>{summary.workloads.flatMap((item) => item.warnings.map((warning) => <p key={`${item.workloadId}-${warning}`}>• {item.title}: {warning}</p>))}</section>}
            {highSavings ? <section className="cta-panel"><div><span className="step-tag">METERLINE ENTERPRISE</span><h3>There may be a meaningful opportunity here.</h3><p>Your modeled savings exceed $1,000/month. A deeper review can validate quality, traffic patterns, and implementation effort.</p></div><div className="enterprise-action"><span className="enterprise-note">Save this report, then request a review from the Meterline team.</span><button className="button button-primary" onClick={() => setLeadOpen((open) => !open)}>{leadOpen ? 'Close request form' : 'Request enterprise review'} →</button></div></section> : lowSavings ? <section className="panel low-savings"><b>Small optimization opportunity detected</b><p>Current modeled savings are below $50/month. You may get more value by consolidating workloads or revisiting assumptions as usage grows.</p></section> : <section className="panel low-savings"><b>Worth validating with real traffic</b><p>Your estimate suggests potential savings. Validate model quality and provider pricing before changing production workloads.</p></section>}
            <section className="panel persistence-panel">
              <div className="chart-heading"><div><h4>Save and share this report</h4><p>Store a server-calculated snapshot, create a public link, or email the summary.</p></div><span className="saved-indicator">{savedReport ? '● SAVED' : '○ NOT SAVED'}</span></div>
              <div className="report-save-row"><label className="field"><span className="field-label">Report name</span><input value={reportName} maxLength={120} onChange={(event) => { setReportName(event.target.value); invalidateSavedReport(); }} /></label><button className="button button-primary" onClick={handleSaveReport} disabled={savingReport || !reportName.trim()}>{savingReport ? 'Saving…' : savedReport ? 'Save new snapshot' : 'Save report'} →</button></div>
              {saveFeedback && <p className="alert info">{saveFeedback}</p>}
              {savedReport && <>
                <div className="share-actions-grid">
                  <div className="share-action-card"><b>Public share link</b><p>Public view excludes lead contact details and internal database IDs.</p><button className="button button-outline" onClick={handleCreateShare} disabled={sharingReport}>{sharingReport ? 'Creating…' : shareUrl ? 'Create another link' : 'Create share link'}</button>{shareUrl && <div className="share-link-row"><input readOnly value={shareUrl} aria-label="Public report URL"/><button className="button button-outline" onClick={handleCopyShare}>Copy</button></div>}{shareFeedback && <small className="micro-note">{shareFeedback}</small>}</div>
                  <div className="share-action-card"><b>Email report</b><p>Send a summary of this saved report using Resend.</p><div className="email-row"><input type="email" value={recipientEmail} onChange={(event) => setRecipientEmail(event.target.value)} placeholder="recipient@company.com"/><button className="button button-outline" onClick={handleEmailReport} disabled={sendingEmail || !recipientEmail.trim()}>{sendingEmail ? 'Sending…' : 'Send email'}</button></div>{emailFeedback && <small className="micro-note">{emailFeedback}</small>}</div>
                </div>
              </>}
              {leadOpen && highSavings && <form className="lead-form" onSubmit={handleLeadSubmit}><div><b>Request an enterprise review</b><p>Share contact details so the Meterline team can follow up about this estimate.</p></div><div className="lead-fields"><label className="field"><span className="field-label">Your name</span><input required minLength={2} maxLength={100} value={leadName} onChange={(event) => setLeadName(event.target.value)} /></label><label className="field"><span className="field-label">Work email</span><input required type="email" value={leadEmail} onChange={(event) => setLeadEmail(event.target.value)} /></label><label className="field"><span className="field-label">Company</span><input required maxLength={120} value={leadCompany} onChange={(event) => setLeadCompany(event.target.value)} /></label></div><label className="field"><span className="field-label">Anything we should know? (optional)</span><textarea rows={3} maxLength={1000} value={leadMessage} onChange={(event) => setLeadMessage(event.target.value)} /></label><label className="consent-row"><input type="checkbox" checked={leadConsent} onChange={(event) => setLeadConsent(event.target.checked)} required/> I agree that Meterline may contact me about this request.</label><button className="button button-primary" type="submit" disabled={submittingLead || !savedReport}>{submittingLead ? 'Submitting…' : 'Submit request'} →</button></form>}
              {leadFeedback && <p className="alert info">{leadFeedback}</p>}
              {!savedReport && <p className="micro-note">Save the report first to enable public sharing, email delivery, and lead capture.</p>}
            </section>
            <p className="disclaimer">Important: These are indicative estimates based on the catalog snapshot and assignment assumptions. They are not guaranteed savings or a live provider quote. Confirm current provider pricing, quality benchmarks, cache eligibility, and contract terms before acting.</p>
          </>}
        </>}
        <footer className="footer">TOKENWISE BY METERLINE <span>·</span> Transparent AI infrastructure economics</footer>
      </main>
    </div>
  );
}

function Metric({ label, value, note, icon, accent = false }: { label: string; value: string; note: string; icon: string; accent?: boolean }) {
  return <article className={`metric-card ${accent ? 'metric-accent' : ''}`}><div className="metric-top"><span>{label}</span><i>{icon}</i></div><strong>{value}</strong><small>{note}</small></article>;
}
