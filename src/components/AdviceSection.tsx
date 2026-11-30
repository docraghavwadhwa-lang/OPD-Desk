import React, { useState } from 'react';
import { AlertOctagon, Check, Plus, MessageSquare } from 'lucide-react';
import { AdviceDetails } from '../types';
import { BILINGUAL_ADVICE_PRESETS } from '../data/bilingualAdvice';

interface AdviceSectionProps {
  advice: AdviceDetails;
  onChangeAdvice: (advice: AdviceDetails) => void;
}

export const AdviceSection: React.FC<AdviceSectionProps> = ({
  advice,
  onChangeAdvice,
}) => {
  const [customAdviceInput, setCustomAdviceInput] = useState('');
  const [customRedFlagInput, setCustomRedFlagInput] = useState('');

  const toggleAdvicePreset = (id: string) => {
    const isSelected = advice.generalAdvice.includes(id);
    onChangeAdvice({
      ...advice,
      generalAdvice: isSelected
        ? advice.generalAdvice.filter((item) => item !== id)
        : [...advice.generalAdvice, id],
    });
  };

  const toggleRedFlagPreset = (id: string) => {
    const isSelected = advice.redFlags.includes(id);
    onChangeAdvice({
      ...advice,
      redFlags: isSelected
        ? advice.redFlags.filter((item) => item !== id)
        : [...advice.redFlags, id],
    });
  };

  const generalPresets = BILINGUAL_ADVICE_PRESETS.filter(
    (p) => p.category === 'general' || p.category === 'diet'
  );

  const redFlagPresets = BILINGUAL_ADVICE_PRESETS.filter(
    (p) => p.category === 'redFlags'
  );

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-slate-200/80 p-5 space-y-4">
      <div className="flex items-center justify-between pb-3 border-b border-slate-100">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-sky-50 text-sky-600 flex items-center justify-center font-bold">
            8
          </div>
          <div>
            <h2 className="text-sm font-bold text-slate-900 tracking-tight">
              Clinical Advice, Diet, Red Flags & Follow-Up
            </h2>
            <p className="text-[11px] text-slate-500">
              {advice.isBilingual
                ? 'Bilingual Mode Active: English instructions printed with pure Devanagari Hindi below'
                : 'English Only Mode Active'}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onChangeAdvice({ ...advice, isBilingual: !advice.isBilingual })}
          className={`px-3 py-1 rounded-lg text-xs font-bold border transition-colors ${
            advice.isBilingual
              ? 'bg-amber-100 text-amber-900 border-amber-300'
              : 'bg-slate-100 text-slate-700 border-slate-200'
          }`}
        >
          {advice.isBilingual ? 'Bilingual (Eng + हिंदी)' : 'English Only'}
        </button>
      </div>

      {/* A. GENERAL ADVICE & DIET */}
      <div className="space-y-2">
        <label className="block text-xs font-semibold text-slate-700">
          General Instructions & Dietary Advice:
        </label>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {generalPresets.map((item) => {
            const active = advice.generalAdvice.includes(item.id);
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => toggleAdvicePreset(item.id)}
                className={`p-2.5 rounded-xl border text-left transition-all ${
                  active
                    ? 'bg-sky-50 border-sky-300 text-sky-950 shadow-2xs'
                    : 'bg-slate-50/70 border-slate-200 text-slate-700 hover:bg-slate-100'
                }`}
              >
                <div className="flex items-start gap-1.5">
                  <div className={`mt-0.5 p-0.5 rounded ${active ? 'bg-sky-600 text-white' : 'text-slate-400'}`}>
                    <Check className="w-3 h-3" />
                  </div>
                  <div className="text-xs">
                    <div className="font-semibold leading-tight">{item.english}</div>
                    {advice.isBilingual && (
                      <div className="text-[11px] text-slate-500 mt-1 font-normal leading-tight">
                        {item.hindi}
                      </div>
                    )}
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Custom Advice: Others, Please Specify */}
        <div className="flex items-center gap-2 pt-1">
          <input
            type="text"
            value={customAdviceInput}
            onChange={(e) => setCustomAdviceInput(e.target.value)}
            placeholder="Others, please specify custom clinical advice..."
            className="flex-1 px-3 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
          />
          <button
            type="button"
            onClick={() => {
              if (customAdviceInput.trim()) {
                onChangeAdvice({
                  ...advice,
                  customAdvice: advice.customAdvice
                    ? `${advice.customAdvice}; ${customAdviceInput.trim()}`
                    : customAdviceInput.trim(),
                });
                setCustomAdviceInput('');
              }
            }}
            className="px-3 py-1.5 text-xs font-semibold text-sky-700 bg-sky-50 border border-sky-200 rounded-lg"
          >
            Add
          </button>
        </div>
      </div>

      {/* B. RED FLAGS / EMERGENCY WARNING SIGNS */}
      <div className="space-y-2 pt-2 border-t border-slate-100">
        <label className="block text-xs font-semibold text-rose-800 flex items-center gap-1">
          <AlertOctagon className="w-3.5 h-3.5 text-rose-600" />
          Red Flags & Emergency Warning Signs (Immediate ER Consultation):
        </label>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {redFlagPresets.map((item) => {
            const active = advice.redFlags.includes(item.id);
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => toggleRedFlagPreset(item.id)}
                className={`p-2.5 rounded-xl border text-left transition-all ${
                  active
                    ? 'bg-rose-50 border-rose-300 text-rose-950 shadow-2xs'
                    : 'bg-slate-50/70 border-slate-200 text-slate-700 hover:bg-slate-100'
                }`}
              >
                <div className="flex items-start gap-1.5">
                  <div className={`mt-0.5 p-0.5 rounded ${active ? 'bg-rose-600 text-white' : 'text-slate-400'}`}>
                    <Check className="w-3 h-3" />
                  </div>
                  <div className="text-xs">
                    <div className="font-semibold leading-tight text-rose-900">{item.english}</div>
                    {advice.isBilingual && (
                      <div className="text-[11px] text-rose-700/80 mt-1 font-normal leading-tight">
                        {item.hindi}
                      </div>
                    )}
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Custom Red Flags: Others, Please Specify */}
        <div className="flex items-center gap-2 pt-1">
          <input
            type="text"
            value={customRedFlagInput}
            onChange={(e) => setCustomRedFlagInput(e.target.value)}
            placeholder="Others, please specify custom red flag / emergency instruction..."
            className="flex-1 px-3 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
          />
          <button
            type="button"
            onClick={() => {
              if (customRedFlagInput.trim()) {
                onChangeAdvice({
                  ...advice,
                  customRedFlags: advice.customRedFlags
                    ? `${advice.customRedFlags}; ${customRedFlagInput.trim()}`
                    : customRedFlagInput.trim(),
                });
                setCustomRedFlagInput('');
              }
            }}
            className="px-3 py-1.5 text-xs font-semibold text-rose-700 bg-rose-50 border border-rose-200 rounded-lg"
          >
            Add
          </button>
        </div>
      </div>

      {/* C. FOLLOW UP INSTRUCTION */}
      <div className="pt-2 border-t border-slate-100">
        <label className="block text-xs font-semibold text-slate-700 mb-1 flex items-center gap-1">
          <MessageSquare className="w-3.5 h-3.5 text-sky-600" />
          Follow-up Instructions (Review in OPD):
        </label>
        <div className="flex flex-wrap gap-2 mb-2">
          {['Review after 3 days with reports', 'Review after 5 days', 'Review after 1 week', 'Review SOS if symptoms worsen'].map((fu) => (
            <button
              key={fu}
              type="button"
              onClick={() => onChangeAdvice({ ...advice, followUp: fu })}
              className={`px-2.5 py-1 rounded-md text-xs font-medium border transition-colors ${
                advice.followUp === fu
                  ? 'bg-sky-600 text-white border-sky-600 shadow-2xs'
                  : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
              }`}
            >
              {fu}
            </button>
          ))}
        </div>
        <input
          type="text"
          value={advice.followUp}
          onChange={(e) => onChangeAdvice({ ...advice, followUp: e.target.value })}
          placeholder="e.g. Review after 3 days with CBC & Urine R/M reports"
          className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white focus:ring-1 focus:ring-sky-500 font-medium"
        />
      </div>
    </div>
  );
};
