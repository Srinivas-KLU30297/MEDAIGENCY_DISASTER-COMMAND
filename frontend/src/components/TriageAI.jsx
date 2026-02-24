import { useState } from 'react';
import { triagePatient } from '../api';
import { Activity, HeartPulse, Droplets, Thermometer, User, FileText, AlertCircle } from 'lucide-react';

const TriageAI = () => {
    const [formData, setFormData] = useState({
        age: 45,
        spo2: 98,
        heart_rate: 80,
        bp_systolic: 120,
        symptom_score: 2
    });

    const [result, setResult] = useState(null);
    const [isProcessing, setIsProcessing] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setIsProcessing(true);
        try {
            const res = await triagePatient(formData);
            setResult(res.data);
        } catch (error) {
            console.error("Triage Error", error);
        } finally {
            setIsProcessing(false);
        }
    };

    const handleChange = (e) => {
        setFormData({ ...formData, [e.target.name]: parseInt(e.target.value) });
    };

    return (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Input Form */}
            <div className="bg-slate-800 p-8 rounded-xl border border-slate-700 shadow-xl">
                <div className="flex items-center gap-3 mb-8 pb-4 border-b border-slate-700">
                    <div className="p-3 bg-blue-500/10 rounded-lg">
                        <User className="text-blue-400 w-6 h-6" />
                    </div>
                    <div>
                        <h2 className="text-xl font-bold text-slate-100">Patient Vitals Input</h2>
                        <p className="text-sm text-slate-400">Enter field data for AI triage calculation</p>
                    </div>
                </div>

                <form onSubmit={handleSubmit} className="space-y-6">
                    <div className="grid grid-cols-2 gap-6">
                        <div className="space-y-2">
                            <label className="text-sm font-medium text-slate-300 flex items-center gap-2">
                                <User size={16} className="text-slate-500" /> Age
                            </label>
                            <input
                                type="number" name="age"
                                value={formData.age} onChange={handleChange}
                                className="w-full bg-slate-900 border border-slate-700 text-white rounded-lg px-4 py-3 focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                                required
                            />
                        </div>
                        <div className="space-y-2">
                            <label className="text-sm font-medium text-slate-300 flex items-center gap-2">
                                <Wind size={16} className="text-cyan-500" /> SpO2 (%)
                            </label>
                            <input
                                type="number" name="spo2"
                                value={formData.spo2} onChange={handleChange}
                                className="w-full bg-slate-900 border border-slate-700 text-white rounded-lg px-4 py-3 focus:ring-2 focus:ring-cyan-500 focus:border-transparent transition-all"
                                required
                            />
                        </div>
                        <div className="space-y-2">
                            <label className="text-sm font-medium text-slate-300 flex items-center gap-2">
                                <HeartPulse size={16} className="text-rose-500" /> Heart Rate (BPM)
                            </label>
                            <input
                                type="number" name="heart_rate"
                                value={formData.heart_rate} onChange={handleChange}
                                className="w-full bg-slate-900 border border-slate-700 text-white rounded-lg px-4 py-3 focus:ring-2 focus:ring-rose-500 focus:border-transparent transition-all"
                                required
                            />
                        </div>
                        <div className="space-y-2">
                            <label className="text-sm font-medium text-slate-300 flex items-center gap-2">
                                <Activity size={16} className="text-emerald-500" /> BP Systolic
                            </label>
                            <input
                                type="number" name="bp_systolic"
                                value={formData.bp_systolic} onChange={handleChange}
                                className="w-full bg-slate-900 border border-slate-700 text-white rounded-lg px-4 py-3 focus:ring-2 focus:ring-emerald-500 focus:border-transparent transition-all"
                                required
                            />
                        </div>
                    </div>

                    <div className="space-y-2">
                        <label className="text-sm font-medium text-slate-300 flex justify-between">
                            <span className="flex items-center gap-2"><Thermometer size={16} className="text-amber-500" /> Symptom Severity Score</span>
                            <span className="text-slate-500">0-10</span>
                        </label>
                        <input
                            type="range" name="symptom_score" min="0" max="10"
                            value={formData.symptom_score} onChange={handleChange}
                            className="w-full h-2 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-blue-500"
                        />
                        <div className="flex justify-between text-xs text-slate-500">
                            <span>Mild</span>
                            <span>Moderate</span>
                            <span>Severe</span>
                        </div>
                    </div>

                    <button
                        type="submit"
                        disabled={isProcessing}
                        className="w-full bg-blue-600 hover:bg-blue-500 text-white font-medium py-4 px-6 rounded-lg transition-colors flex justify-center items-center gap-2 mt-4 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                        {isProcessing ? (
                            <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                        ) : (
                            <><FileText size={18} /> Run AI Triage Assessment</>
                        )}
                    </button>
                </form>
            </div>

            {/* Result Card */}
            <div className="h-full">
                {result ? (
                    <div className={`h-full bg-slate-800 p-8 rounded-xl border shadow-2xl flex flex-col justify-center relative overflow-hidden transition-all ${result.category === 'Immediate' ? 'border-red-500/50 bg-gradient-to-b from-slate-800 to-red-900/20' :
                            result.category === 'Urgent' ? 'border-amber-500/50 bg-gradient-to-b from-slate-800 to-amber-900/20' :
                                'border-emerald-500/50 bg-gradient-to-b from-slate-800 to-emerald-900/20'
                        }`}>

                        <div className="absolute top-0 right-0 w-64 h-64 bg-white/5 rounded-full blur-3xl -mr-20 -mt-20"></div>

                        <div className="relative z-10 text-center">
                            <div className="inline-flex items-center justify-center p-4 rounded-full bg-slate-900 mb-6 border border-slate-700">
                                <AlertCircle className={`w-12 h-12 ${result.category === 'Immediate' ? 'text-red-500' :
                                        result.category === 'Urgent' ? 'text-amber-500' :
                                            'text-emerald-500'
                                    }`} />
                            </div>

                            <h3 className="text-sm font-bold tracking-widest text-slate-400 uppercase mb-2">Predicted Category</h3>
                            <div className={`text-5xl font-black mb-6 tracking-tight ${result.category === 'Immediate' ? 'text-red-400' :
                                    result.category === 'Urgent' ? 'text-amber-400' :
                                        'text-emerald-400'
                                }`}>
                                {result.category}
                            </div>

                            <div className="flex justify-center mb-8">
                                <div className="bg-slate-900/80 px-6 py-4 rounded-xl border border-slate-700 backdrop-blur-sm inline-flex flex-col items-center">
                                    <span className="text-sm text-slate-400 mb-1">AI Criticality Score</span>
                                    <span className="text-3xl font-bold text-white">{result.criticality_score}<span className="text-lg text-slate-500">/100</span></span>
                                </div>
                            </div>

                            <div className="bg-slate-900/50 p-6 rounded-xl border border-slate-700/50 text-left">
                                <h4 className="text-sm font-semibold text-slate-300 mb-2 flex items-center gap-2">
                                    <FileText size={16} /> Recommended Protocol
                                </h4>
                                <p className="text-slate-100 leading-relaxed">
                                    {result.recommended_action}
                                </p>
                            </div>
                        </div>
                    </div>
                ) : (
                    <div className="h-full bg-slate-800/50 p-8 rounded-xl border border-slate-700/50 shadow-inner flex flex-col items-center justify-center text-center opacity-70 border-dashed">
                        <div className="w-20 h-20 bg-slate-800 rounded-full flex items-center justify-center mb-4 border border-slate-700 shadow-sm">
                            <Activity className="w-10 h-10 text-slate-600" />
                        </div>
                        <h3 className="text-xl font-medium text-slate-400 mb-2">Awaiting Patient Data</h3>
                        <p className="text-slate-500 max-w-sm">Enter vitals and symptoms on the left to generate an AI-assisted triage assessment.</p>
                    </div>
                )}
            </div>
        </div>
    );
};

// Simple Lucide icon fallback for Wind since I missed importing it
const Wind = (props) => (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}><path d="M12.8 19.6A2 2 0 1 0 14 16H2" /><path d="M17.5 8a2.5 2.5 0 1 1 2 4H2" /><path d="M9.8 4.4A2 2 0 1 1 11 8H2" /></svg>
);

export default TriageAI;
