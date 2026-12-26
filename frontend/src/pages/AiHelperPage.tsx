import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Sparkles, Send, Bot, Cpu } from 'lucide-react';
import { apiFetch } from '../lib/api';
import { useToast } from '../components/Toast';

interface ReorderSuggestion {
  productId: string;
  sku: string;
  name: string;
  currentStock: number;
  reorderLevel: number;
  recentSold7d: number;
  suggestedQty: number;
  unit: string;
  rationale: string;
}

interface AiResponse {
  mode: 'gemini' | 'rule-based';
  modelLabel: string;
  answer: string;
  suggestions: ReorderSuggestion[];
}

const SAMPLE_QUESTIONS = [
  'Which products are low on stock?',
  'What is my total stock value?',
  'Show top-selling products',
  'Suggest reorder quantities',
];

export function AiHelperPage() {
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [question, setQuestion] = useState('Suggest reorder quantities');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<AiResponse | null>(null);

  const ask = async (q: string) => {
    if (!q.trim()) return;
    setLoading(true);
    try {
      const res = await apiFetch<AiResponse>('/ai/query', {
        method: 'POST',
        body: JSON.stringify({ question: q }),
      });
      setResult(res);
    } catch (err) {
      showToast((err as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    ask('Suggest reorder quantities');
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    ask(question);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
            <Sparkles className="w-6 h-6 text-blue-600" />
            AI Inventory Helper
          </h1>
          <p className="text-sm text-slate-500">
            Ask questions grounded in live database stock & sales velocity
          </p>
        </div>
        {result && (
          <span
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border ${
              result.mode === 'gemini'
                ? 'bg-blue-50 text-blue-700 border-blue-200'
                : 'bg-amber-50 text-amber-800 border-amber-200'
            }`}
          >
            <Cpu className="w-3.5 h-3.5" />
            {result.modelLabel}
          </span>
        )}
      </div>

      {/* Prompt bar */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4">
        <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-2">
          <input
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="Ask about low stock, total stock value, top sellers, or a specific SKU..."
            className="flex-1 px-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700 disabled:opacity-50"
          >
            <Send className="w-4 h-4" />
            {loading ? 'Thinking...' : 'Ask AI'}
          </button>
        </form>

        <div className="flex flex-wrap gap-2">
          {SAMPLE_QUESTIONS.map((q) => (
            <button
              key={q}
              type="button"
              onClick={() => {
                setQuestion(q);
                ask(q);
              }}
              className="px-3 py-1.5 rounded-full bg-slate-100 hover:bg-slate-200 text-xs font-medium text-slate-700 transition-colors"
            >
              {q}
            </button>
          ))}
        </div>
      </div>

      {/* Answer */}
      {result && (
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
            <Bot className="w-4 h-4 text-blue-600" />
            Assistant Response
          </div>
          <div className="text-sm text-slate-700 whitespace-pre-line leading-relaxed bg-slate-50 p-4 rounded-xl border border-slate-200">
            {result.answer}
          </div>
        </div>
      )}

      {/* Reorder Suggestions Table */}
      {result && result.suggestions.length > 0 && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200">
            <h2 className="text-base font-semibold text-slate-900">
              Smart Reorder Suggestions (Based on Stock & 7-Day Sales Velocity)
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 text-slate-600 text-xs uppercase">
                <tr>
                  <th className="px-4 py-3">SKU</th>
                  <th className="px-4 py-3">Product</th>
                  <th className="px-4 py-3">Stock / Threshold</th>
                  <th className="px-4 py-3">7d Sold</th>
                  <th className="px-4 py-3">Suggested Reorder</th>
                  <th className="px-4 py-3">Rationale</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {result.suggestions.map((s) => (
                  <tr
                    key={s.productId}
                    onClick={() => navigate(`/products/${s.productId}`)}
                    className="hover:bg-[#FAF8F2] cursor-pointer transition-colors"
                  >
                    <td className="px-4 py-3 font-mono text-xs font-semibold">{s.sku}</td>
                    <td className="px-4 py-3 font-medium text-slate-900">{s.name}</td>
                    <td className="px-4 py-3">
                      <span className="font-bold text-rose-600">{s.currentStock}</span> / {s.reorderLevel} {s.unit}
                    </td>
                    <td className="px-4 py-3">{s.recentSold7d} {s.unit}</td>
                    <td className="px-4 py-3 font-bold text-blue-700">
                      +{s.suggestedQty} {s.unit}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">{s.rationale}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
