import { formatMoney } from '../../utils/locale';
import { DEFAULT_CURRENCY } from '../../config/currency';
import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { db } from '../../db';
import { CLINIC_ID, type LeadStatus } from '../../types';
import { Plus, MoveRight, CheckCircle2 } from 'lucide-react';
import { translations } from '../../utils/translations';

const STAGES: LeadStatus[] = ['New', 'Contacted', 'Interested', 'Converted', 'Lost'];

export const LeadsPipeline: React.FC = () => {
  const { leads, branches, refreshData, dispatchAuditLog, settings } = useApp();
  const t = translations[settings?.language === 'ar' ? 'ar' : 'en'];
  const lang = settings?.language === 'ar' ? 'ar' : 'en';

  const stageLabel = (stage: LeadStatus): string => {
    const map: Record<LeadStatus, string> = {
      New: t.stageNew,
      Contacted: t.stageContacted,
      Interested: t.stageInterested,
      Converted: t.stageConverted,
      Lost: t.stageLost,
    };
    return map[stage];
  };

  const sourceLabel = (value: string): string => {
    const map: Record<string, string> = {
      'Google Ads': t.sourceGoogleAds,
      'Instagram Promo': t.sourceInstagramPromo,
      'Website Contact Form': t.sourceWebsiteContactForm,
      'Walk-in Referral': t.sourceWalkInReferral,
    };
    return map[value] ?? value;
  };

  const [modalOpen, setModalOpen] = useState(false);
  const [formData, setFormData] = useState({
    fullName: '',
    phone: '',
    email: '',
    source: 'Google Ads',
    value: 100,
    notes: ''
  });

  const currency = settings?.currency || DEFAULT_CURRENCY;

  const totalPipelineVal = leads.reduce((sum, l) => sum + l.value, 0);
  const activeLeads = leads.filter(l => l.status !== 'Converted' && l.status !== 'Lost').length;

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const org = CLINIC_ID;
    await db.leads.create(org, {
      branchId: branches[0]?.id || '',
      fullName: formData.fullName,
      phone: formData.phone,
      email: formData.email,
      source: formData.source,
      status: 'New',
      value: Number(formData.value),
      notes: formData.notes
    });

    await dispatchAuditLog("Lead Captured", `Captured new CRM Lead: ${formData.fullName} ($${formData.value})`);
    setModalOpen(false);
    setFormData({ fullName: '', phone: '', email: '', source: 'Google Ads', value: 100, notes: '' });
    await refreshData();
  };

  const handleUpdateStatus = async (id: string, name: string, nextStatus: LeadStatus) => {
    const org = CLINIC_ID;
    await db.leads.update(org, id, { status: nextStatus });
    await dispatchAuditLog("Lead Advanced", `Moved CRM Lead ${name} status to ${nextStatus}`);
    await refreshData();
  };

  return (
    <div className="space-y-6">
      
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-slate-900">{t.leadPipeline}</h2>
          <p className="text-xs text-slate-500">{t.inquiriesHelp}</p>
        </div>
        
        <button 
          onClick={() => setModalOpen(true)}
          className="btn-primary px-3 py-2 text-xs flex items-center gap-1.5"
        >
          <Plus className="h-4 w-4" />
          <span>{t.addNewLead}</span>
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="card p-5 rounded-2xl border-slate-200 bg-gradient-to-b from-slate-900/60 to-slate-950/40">
          <p className="text-xs text-slate-500 font-bold uppercase tracking-wider">{t.pipelineValue}</p>
          <h4 className="text-2xl font-bold text-brand-700 mt-1">{formatMoney(totalPipelineVal, currency, lang)}</h4>
        </div>
        <div className="card p-5 rounded-2xl border-slate-200 bg-gradient-to-b from-slate-900/60 to-slate-950/40">
          <p className="text-xs text-slate-500 font-bold uppercase tracking-wider">{t.activeInquiries}</p>
          <h4 className="text-2xl font-bold text-slate-900 mt-1">{activeLeads} {t.inquiriesWord}</h4>
        </div>
        <div className="card p-5 rounded-2xl border-slate-200 bg-gradient-to-b from-slate-900/60 to-slate-950/40">
          <p className="text-xs text-slate-500 font-bold uppercase tracking-wider">{t.newInquiries}</p>
          <h4 className="text-2xl font-bold text-slate-900 mt-1">{leads.filter((lead) => lead.status === 'New').length}</h4>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-4 overflow-x-auto pb-4">
        {STAGES.map(stage => {
          const stageLeads = leads.filter(l => l.status === stage);
          
          return (
            <div key={stage} className="bg-white/20 border border-slate-200 p-4 rounded-2xl min-w-[220px] space-y-4 flex flex-col">
              <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                <span className="text-xs font-bold text-slate-900 tracking-wide">{stageLabel(stage)}</span>
                <span className="text-[10px] bg-slate-100 text-slate-400 font-bold px-2 py-0.5 rounded-full">
                  {stageLeads.length}
                </span>
              </div>

              <div className="space-y-3 flex-1 overflow-y-auto max-h-[420px] min-h-[150px]">
                {stageLeads.length === 0 ? (
                  <p className="text-[10px] text-slate-600 text-center py-8">{t.dropLeadsHere}</p>
                ) : (
                  stageLeads.map(lead => (
                    <div key={lead.id} className="card p-4 rounded-xl border-slate-200 flex flex-col justify-between gap-3 bg-slate-50 hover:border-brand-500/20 transition-all">
                      <div>
                        <h5 className="text-xs font-bold text-slate-900">{lead.fullName}</h5>
                        <p className="text-[9px] text-brand-600 font-bold mt-0.5">{sourceLabel(lead.source)}</p>
                        <p className="text-xs font-bold text-slate-800 mt-1">{formatMoney(lead.value, currency, lang)}</p>
                      </div>

                      {lead.notes && (
                        <p className="text-[10px] text-slate-400 italic line-clamp-2 leading-relaxed bg-slate-50/30 p-2 rounded-lg">
                          {lead.notes}
                        </p>
                      )}

                      <div className="flex items-center justify-between pt-2 border-t border-slate-200">
                        <span className="text-[9px] text-slate-500 font-semibold">
                          {new Date(lead.createdAt).toLocaleDateString([], {month:'short', day:'numeric'})}
                        </span>

                        <div className="flex items-center gap-1">
                          {stage !== 'Converted' && (
                            <button
                              onClick={() => handleUpdateStatus(lead.id, lead.fullName, 'Converted')}
                              className="p-1 hover:bg-green-500/10 text-green-500 rounded"
                              title={t.markConverted}
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                          {stage !== 'Lost' && stage !== 'Converted' && (
                            <button
                              onClick={() => {
                                const currIdx = STAGES.indexOf(stage);
                                const nextStage = STAGES[currIdx + 1];
                                if (nextStage) handleUpdateStatus(lead.id, lead.fullName, nextStage);
                              }}
                              className="p-1 hover:bg-brand-500/10 text-brand-600 rounded"
                              title={t.advanceLead}
                            >
                              <MoveRight className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          );
        })}
      </div>

      {modalOpen && (
        <div className="fixed inset-0 bg-slate-50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-3xl w-full max-w-md p-6 shadow-2xl relative animate-in zoom-in-95 duration-150">
            <h3 className="text-lg font-bold text-slate-900 mb-4">{t.addNewLead}</h3>

            <form onSubmit={handleCreate} className="space-y-4">
              <div>
                <label className="block text-[10px] text-slate-400 uppercase tracking-widest font-bold mb-1">{t.fullName}</label>
                <input
                  type="text"
                  required
                  value={formData.fullName}
                  onChange={(e) => setFormData(prev => ({ ...prev, fullName: e.target.value }))}
                  className="w-full input-field text-xs"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] text-slate-400 uppercase tracking-widest font-bold mb-1">{t.phone}</label>
                  <input
                    type="tel"
                    required
                    value={formData.phone}
                    onChange={(e) => setFormData(prev => ({ ...prev, phone: e.target.value }))}
                    className="w-full input-field text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-slate-400 uppercase tracking-widest font-bold mb-1">{t.email}</label>
                  <input
                    type="email"
                    required
                    value={formData.email}
                    onChange={(e) => setFormData(prev => ({ ...prev, email: e.target.value }))}
                    className="w-full input-field text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] text-slate-400 uppercase tracking-widest font-bold mb-1">{t.leadSource}</label>
                  <select
                    value={formData.source}
                    onChange={(e) => setFormData(prev => ({ ...prev, source: e.target.value }))}
                    className="w-full input-field text-xs"
                  >
                    <option value="Google Ads">{t.sourceGoogleAds}</option>
                    <option value="Instagram Promo">{t.sourceInstagramPromo}</option>
                    <option value="Website Contact Form">{t.sourceWebsiteContactForm}</option>
                    <option value="Walk-in Referral">{t.sourceWalkInReferral}</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] text-slate-400 uppercase tracking-widest font-bold mb-1">{t.leadValue} ({currency})</label>
                  <input
                    type="number"
                    required
                    value={formData.value}
                    onChange={(e) => setFormData(prev => ({ ...prev, value: Number(e.target.value) }))}
                    className="w-full input-field text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] text-slate-400 uppercase tracking-widest font-bold mb-1">{t.notes}</label>
                <textarea
                  value={formData.notes}
                  onChange={(e) => setFormData(prev => ({ ...prev, notes: e.target.value }))}
                  rows={3}
                  className="w-full input-field text-xs"
                  placeholder={t.leadNotesPlaceholder}
                />
              </div>

              <div className="flex justify-end gap-2 pt-4 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="btn-secondary px-4 py-2 text-xs"
                >
                  {t.cancel}
                </button>
                <button
                  type="submit"
                  className="btn-primary px-4 py-2 text-xs"
                >
                  {t.addLead}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};
